import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory data store for server-side persistence fallback
let state = {
  users: [
    {
      id: "usr_aluno1",
      name: "Gabriel Santos",
      email: "gabriel@igreja.com",
      role: "aluno",
      congregation: "Sede Central - Ministério de Louvor",
      activeCodeUntil: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      joinedAt: "2026-07-01",
      churchRole: "Membro / Aspirante a Tecladista"
    },
    {
      id: "usr_aluno2",
      name: "Ana Clara Silva",
      email: "anaclara@igreja.com",
      role: "aluno",
      congregation: "Bairro Novo - Grupo de Jovens",
      activeCodeUntil: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // Expired
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
      joinedAt: "2026-07-15",
      churchRole: "Líder de Jovens"
    },
    {
      id: "usr_pastor1",
      name: "Pastor João Carlos",
      email: "pastor.joao@igreja.com",
      role: "pastor",
      congregation: "Sede Central",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      churchRole: "Pastor Titular"
    },
    {
      id: "usr_admin1",
      name: "Pr. Lucas Oliveira (Admin)",
      email: "lucas.admin@igreja.com",
      role: "admin",
      congregation: "Coordenação Geral de Ensino",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
      churchRole: "Coordenador da Escola de Música"
    }
  ],
  pastorCodes: [
    {
      id: "code_1",
      code: "CULTO2026",
      createdBy: "usr_pastor1",
      createdByName: "Pastor João Carlos",
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
      durationHours: 12,
      durationLabel: "12 Horas (Dia de Culto)",
      status: "active",
      usagesCount: 14,
      note: "Código do Culto de Ensino de Quinta-Feira"
    },
    {
      id: "code_2",
      code: "LOUVOR77",
      createdBy: "usr_pastor1",
      createdByName: "Pastor João Carlos",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      durationHours: 24,
      durationLabel: "24 Horas",
      status: "expired",
      usagesCount: 8,
      note: "Culto de Domingo Passado"
    }
  ],
  pastorMessage: "Paz do Senhor, alunos! Que Deus abençoe seus estudos no teclado para honra e glória d'Ele no louvor de nossa igreja.",
};

// API Endpoints
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Verify Pastor Code
app.post("/api/pastor/validate-code", (req, res) => {
  const { code, userId } = req.body;
  if (!code) {
    return res.status(400).json({ success: false, message: "Código não informado." });
  }

  const cleanCode = code.trim().toUpperCase();
  const foundCode = state.pastorCodes.find(
    (c) => c.code.toUpperCase() === cleanCode && c.status === "active" && new Date(c.expiresAt) > new Date()
  );

  if (!foundCode) {
    return res.status(400).json({
      success: false,
      message: "Código inválido, expirado ou revogado pelo pastor. Solicite o novo código ao pastor no culto."
    });
  }

  // Update user activeCodeUntil
  const userIndex = state.users.findIndex(u => u.id === userId);
  if (userIndex !== -1) {
    state.users[userIndex].activeCodeUntil = foundCode.expiresAt;
  }
  foundCode.usagesCount += 1;

  return res.json({
    success: true,
    message: "Código do Culto validado com sucesso! Acesso aos materiais liberado.",
    activeCodeUntil: foundCode.expiresAt,
    pastorName: foundCode.createdByName
  });
});

// Get Pastor Codes
app.get("/api/pastor/codes", (_req, res) => {
  res.json(state.pastorCodes);
});

// Create Pastor Code
app.post("/api/pastor/generate-code", (req, res) => {
  const { customCode, durationHours, note, pastorId, pastorName } = req.body;
  
  const generatedCode = customCode && customCode.trim() 
    ? customCode.trim().toUpperCase() 
    : `CULTO-${Math.floor(1000 + Math.random() * 9000)}`;

  const expiresAt = new Date(Date.now() + (Number(durationHours) || 12) * 60 * 60 * 1000).toISOString();

  const newCodeObj = {
    id: `code_${Date.now()}`,
    code: generatedCode,
    createdBy: pastorId || "usr_pastor1",
    createdByName: pastorName || "Pastor João Carlos",
    createdAt: new Date().toISOString(),
    expiresAt,
    durationHours: Number(durationHours) || 12,
    durationLabel: `${durationHours} Horas`,
    status: "active",
    usagesCount: 0,
    note: note || "Código gerado para liberação do culto"
  };

  state.pastorCodes.unshift(newCodeObj);
  res.json({ success: true, code: newCodeObj });
});

// Revoke Pastor Code
app.post("/api/pastor/revoke-code", (req, res) => {
  const { codeId } = req.body;
  const target = state.pastorCodes.find(c => c.id === codeId);
  if (target) {
    target.status = "revoked";
  }
  res.json({ success: true, pastorCodes: state.pastorCodes });
});

// Set Pastoral Message
app.post("/api/pastor/message", (req, res) => {
  const { message } = req.body;
  state.pastorMessage = message;
  res.json({ success: true, message: state.pastorMessage });
});

app.get("/api/pastor/message", (_req, res) => {
  res.json({ message: state.pastorMessage });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
