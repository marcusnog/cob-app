import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@debtflow/database";
import * as XLSX from "xlsx";
import type { TokenPayload } from "@debtflow/shared-types";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { MappingDto } from "./dto/import.dto";
import { createReadStream } from "fs";
import { unlink, writeFile } from "fs/promises";
import { createWriteStream } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { pipeline } from "stream/promises";
import { Readable } from "stream";

interface ImportJob {
  id: string;
  walletId: string;
  companyId: string;
  fileName: string;
  fileUrl: string;
  status: string;
  totalRows: number;
  processedRows: number;
  successRows: number;
  errorRows: number;
  columnMapping: Record<string, string | null>;
  errors: { row: number; message: string }[];
  preview?: unknown[][];
}

const jobs = new Map<string, ImportJob>();

@Injectable()
export class ImportService {
  private s3: S3Client;

  constructor(private readonly prisma: PrismaService) {
    this.s3 = new S3Client({
      endpoint: process.env.S3_ENDPOINT ?? "http://localhost:9000",
      region: "us-east-1",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY ?? "debtflow",
        secretAccessKey: process.env.S3_SECRET_KEY ?? "debtflow_secret",
      },
      forcePathStyle: true,
    });
  }

  private async ensureWalletAccess(user: TokenPayload, walletId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    if (!wallet) throw new NotFoundException("Wallet not found");
    if (user.role !== "SUPER_ADMIN" && wallet.companyId !== user.tenantId) {
      throw new ForbiddenException("Access denied");
    }
    return wallet;
  }

  async upload(
    file: Express.Multer.File,
    walletId: string,
    user: TokenPayload
  ) {
    const wallet = await this.ensureWalletAccess(user, walletId);
    if (!file?.path) throw new NotFoundException("No file uploaded");

    const jobId = crypto.randomUUID();
    const key = `imports/${user.tenantId}/${jobId}/${file.originalname}`;
    const bucket = process.env.S3_BUCKET ?? "debtflow-imports";

    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: createReadStream(file.path),
          ContentType: file.mimetype,
        })
      );

      const workbook = XLSX.readFile(file.path);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];
      const headers = (data[0] ?? []) as string[];
      const preview = data.slice(0, 11);

      const job: ImportJob = {
        id: jobId,
        walletId,
        companyId: wallet.companyId,
        fileName: file.originalname,
        fileUrl: key,
        status: "PREVIEWING",
        totalRows: data.length - 1,
        processedRows: 0,
        successRows: 0,
        errorRows: 0,
        columnMapping: this.detectColumns(headers),
        errors: [],
        preview,
      };
      jobs.set(jobId, job);

      return {
        id: jobId,
        fileName: file.originalname,
        totalRows: job.totalRows,
        preview: job.preview,
        columnMapping: job.columnMapping,
      };
    } finally {
      await unlink(file.path).catch(() => undefined);
    }
  }

  private detectColumns(headers: string[]): Record<string, string | null> {
    const mapping: Record<string, string | null> = {};
    const lower = (s: string) => String(s ?? "").toLowerCase();
    for (const h of headers) {
      const key = String(h ?? "").trim();
      if (!key) continue;
      const l = lower(key);
      if (l.includes("cpf") || l.includes("cnpj") || l === "documento")
        mapping[key] = "cpfCnpj";
      else if (l.includes("nome") || l === "name") mapping[key] = "name";
      else if (l.includes("email") || l === "e-mail") mapping[key] = "email";
      else if (l.includes("tel") || l.includes("fone") || l === "phone")
        mapping[key] = "phone";
      else if (l.includes("valor") || l.includes("amount"))
        mapping[key] = "originalAmount";
      else if (l.includes("venc") || l.includes("due")) mapping[key] = "dueDate";
      else mapping[key] = null;
    }
    return mapping;
  }

  async getPreview(id: string, user: TokenPayload) {
    const job = jobs.get(id);
    if (!job) throw new NotFoundException("Import job not found");
    await this.ensureWalletAccess(user, job.walletId);
    return {
      preview: job.preview,
      columnMapping: job.columnMapping,
      totalRows: job.totalRows,
    };
  }

  async applyMapping(id: string, dto: MappingDto, user: TokenPayload) {
    const job = jobs.get(id);
    if (!job) throw new NotFoundException("Import job not found");
    await this.ensureWalletAccess(user, job.walletId);
    job.columnMapping = dto.columnMapping ?? job.columnMapping;
    job.status = "VALIDATING";
    return { columnMapping: job.columnMapping };
  }

  async confirmImport(id: string, user: TokenPayload) {
    const job = jobs.get(id);
    if (!job) throw new NotFoundException("Import job not found");
    await this.ensureWalletAccess(user, job.walletId);

    job.status = "IMPORTING";
    const bucket = process.env.S3_BUCKET ?? "debtflow-imports";
    const res = await this.s3.send(
      new GetObjectCommand({ Bucket: bucket, Key: job.fileUrl })
    );
    const body = res.Body;
    if (!body) throw new NotFoundException("File not found");

    const tmpPath = join(tmpdir(), `import-${id}-${Date.now()}.xlsx`);
    try {
      if (body instanceof Readable) {
        await pipeline(body, createWriteStream(tmpPath));
      } else {
        const buf = await body.transformToByteArray();
        await writeFile(tmpPath, Buffer.from(buf));
      }

      const workbook = XLSX.readFile(tmpPath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];
      const headers = (data[0] ?? []) as string[];

      let success = 0;
      let errors = 0;
      for (let i = 1; i < data.length; i++) {
        const row = data[i] as unknown[];
        const record: Record<string, unknown> = {};
        headers.forEach((h, idx) => {
          const field = job.columnMapping[h];
          if (field) record[field] = row[idx];
        });

        try {
          const cpfCnpj = String(record.cpfCnpj ?? "").replace(/\D/g, "");
          const name = String(record.name ?? "").trim();
          if (!cpfCnpj || !name) {
            job.errors.push({ row: i + 1, message: "CPF/CNPJ e nome obrigatórios" });
            errors++;
          } else {
            await this.prisma.debtor.upsert({
              where: {
                walletId_cpfCnpj: { walletId: job.walletId, cpfCnpj },
              },
              create: {
                walletId: job.walletId,
                companyId: job.companyId,
                cpfCnpj,
                name,
                email: record.email ? String(record.email) : null,
                phone: record.phone ? String(record.phone) : null,
              },
              update: {
                name,
                email: record.email ? String(record.email) : null,
                phone: record.phone ? String(record.phone) : null,
              },
            });
            success++;
          }
        } catch (e) {
          job.errors.push({ row: i + 1, message: String(e) });
          errors++;
        }
        job.processedRows = i;
        job.successRows = success;
        job.errorRows = errors;
      }

      job.status = "DONE";
      return {
        totalRows: job.totalRows,
        successRows: job.successRows,
        errorRows: job.errorRows,
      };
    } finally {
      await unlink(tmpPath).catch(() => undefined);
    }
  }

  async getStatus(id: string, user: TokenPayload) {
    const job = jobs.get(id);
    if (!job) throw new NotFoundException("Import job not found");
    await this.ensureWalletAccess(user, job.walletId);
    return {
      status: job.status,
      totalRows: job.totalRows,
      processedRows: job.processedRows,
      successRows: job.successRows,
      errorRows: job.errorRows,
    };
  }

  async getErrors(id: string, user: TokenPayload) {
    const job = jobs.get(id);
    if (!job) throw new NotFoundException("Import job not found");
    await this.ensureWalletAccess(user, job.walletId);
    return { errors: job.errors };
  }
}
