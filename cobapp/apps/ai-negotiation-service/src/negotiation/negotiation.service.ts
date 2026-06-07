import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@debtflow/database";
import type { TokenPayload } from "@debtflow/shared-types";

const sessions = new Map<
  string,
  { id: string; debtorId: string; messages: { role: string; content: string }[] }
>();

@Injectable()
export class NegotiationService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureAccess(user: TokenPayload, debtorId: string) {
    const debtor = await this.prisma.debtor.findUnique({
      where: { id: debtorId },
    });
    if (!debtor) throw new NotFoundException("Debtor not found");
    if (user.tenantId !== debtor.companyId) {
      throw new ForbiddenException("Access denied");
    }
    return debtor;
  }

  async createSession(debtorId: string, channel: string, user: TokenPayload) {
    await this.ensureAccess(user, debtorId);
    const id = crypto.randomUUID();
    const session = {
      id,
      debtorId,
      messages: [] as { role: string; content: string }[],
    };
    sessions.set(id, session);
    return { id, debtorId, channel, status: "ACTIVE" };
  }

  async processMessage(
    sessionId: string,
    content: string,
    user: TokenPayload
  ) {
    const session = sessions.get(sessionId);
    if (!session) throw new NotFoundException("Session not found");
    await this.ensureAccess(user, session.debtorId);

    session.messages.push({ role: "DEBTOR", content });

    const apiKey = process.env.GROQ_API_KEY;
    let aiResponse = "Desculpe, o serviço de IA não está configurado.";

    if (apiKey) {
      try {
        const Groq = (await import("groq-sdk")).default;
        const groq = new Groq({ apiKey });
        const debtor = await this.prisma.debtor.findUnique({
          where: { id: session.debtorId },
          include: { debts: true },
        });
        const totalDebt = debtor?.debts.reduce(
          (s, d) => s + Number(d.currentAmount),
          0
        ) ?? 0;

        const systemPrompt = `Você é Sofia, assistente de cobrança empático. O devedor tem R$ ${totalDebt.toFixed(2)} em dívidas. Seja educado e ofereça opções de parcelamento.`;

        const completion = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: systemPrompt },
            ...session.messages.map((m) => ({
              role: m.role === "DEBTOR" ? ("user" as const) : ("assistant" as const),
              content: m.content,
            })),
          ],
          max_tokens: 500,
        });
        aiResponse = completion.choices[0]?.message?.content ?? aiResponse;
      } catch {
        aiResponse = "Ocorreu um erro ao processar. Um agente entrará em contato em breve.";
      }
    }

    session.messages.push({ role: "AI", content: aiResponse });
    return { role: "AI", content: aiResponse };
  }

  async getSession(sessionId: string, user: TokenPayload) {
    const session = sessions.get(sessionId);
    if (!session) throw new NotFoundException("Session not found");
    await this.ensureAccess(user, session.debtorId);
    return { ...session, status: "ACTIVE" };
  }

  async getDebtorSessions(debtorId: string, user: TokenPayload) {
    await this.ensureAccess(user, debtorId);
    const list = Array.from(sessions.values()).filter(
      (s) => s.debtorId === debtorId
    );
    return list.map((s) => ({ id: s.id, debtorId: s.debtorId, status: "ACTIVE" }));
  }
}
