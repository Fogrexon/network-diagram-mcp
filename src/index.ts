#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MCPサーバーの設定
const server = new Server(
  {
    name: "network-diagram-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// データストア（後でMCPリクエストに応じて更新される）
const dataStore = {
  nodes: [] as Array<{ id: string; label: string; x: number; y: number }>,
  edges: [] as Array<{ from: string; to: string; label?: string }>,
  lastUpdate: new Date().toISOString(),
};

// ツールの定義
const tools: Tool[] = [
  {
    name: "add_node",
    description: "ネットワークダイアグラムにノードを追加します",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ノードのID",
        },
        label: {
          type: "string",
          description: "ノードのラベル",
        },
        x: {
          type: "number",
          description: "X座標（オプション）",
        },
        y: {
          type: "number",
          description: "Y座標（オプション）",
        },
      },
      required: ["id", "label"],
    },
  },
  {
    name: "add_edge",
    description: "ネットワークダイアグラムにエッジ（接続）を追加します",
    inputSchema: {
      type: "object",
      properties: {
        from: {
          type: "string",
          description: "開始ノードのID",
        },
        to: {
          type: "string",
          description: "終了ノードのID",
        },
        label: {
          type: "string",
          description: "エッジのラベル（オプション）",
        },
      },
      required: ["from", "to"],
    },
  },
  {
    name: "clear_diagram",
    description: "ネットワークダイアグラムをクリアします",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

// ツール一覧を返すハンドラ
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools,
}));

// ツール実行ハンドラ
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "add_node": {
      const { id, label, x = Math.random() * 800, y = Math.random() * 600 } = args as {
        id: string;
        label: string;
        x?: number;
        y?: number;
      };

      dataStore.nodes.push({ id, label, x, y });
      dataStore.lastUpdate = new Date().toISOString();

      return {
        content: [
          {
            type: "text",
            text: `ノード "${label}" (ID: ${id}) を追加しました`,
          },
        ],
      };
    }

    case "add_edge": {
      const { from, to, label } = args as {
        from: string;
        to: string;
        label?: string;
      };

      dataStore.edges.push({ from, to, label });
      dataStore.lastUpdate = new Date().toISOString();

      return {
        content: [
          {
            type: "text",
            text: `エッジ ${from} -> ${to}${label ? ` (${label})` : ""} を追加しました`,
          },
        ],
      };
    }

    case "clear_diagram": {
      dataStore.nodes = [];
      dataStore.edges = [];
      dataStore.lastUpdate = new Date().toISOString();

      return {
        content: [
          {
            type: "text",
            text: "ダイアグラムをクリアしました",
          },
        ],
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

// Expressサーバーの設定
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 静的ファイルの配信
app.use(express.static(path.join(__dirname, "public")));

// APIエンドポイント
app.get("/api/diagram", (req, res) => {
  res.json(dataStore);
});

app.post("/api/diagram/node", (req, res) => {
  const { id, label, x = Math.random() * 800, y = Math.random() * 600 } = req.body;

  if (!id || !label) {
    return res.status(400).json({ error: "id and label are required" });
  }

  dataStore.nodes.push({ id, label, x, y });
  dataStore.lastUpdate = new Date().toISOString();

  res.json({ success: true, node: { id, label, x, y } });
});

app.post("/api/diagram/edge", (req, res) => {
  const { from, to, label } = req.body;

  if (!from || !to) {
    return res.status(400).json({ error: "from and to are required" });
  }

  dataStore.edges.push({ from, to, label });
  dataStore.lastUpdate = new Date().toISOString();

  res.json({ success: true, edge: { from, to, label } });
});

app.delete("/api/diagram", (req, res) => {
  dataStore.nodes = [];
  dataStore.edges = [];
  dataStore.lastUpdate = new Date().toISOString();

  res.json({ success: true, message: "Diagram cleared" });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// HTTPサーバーの起動
const httpServer = app.listen(PORT, () => {
  console.error(`HTTP server running on http://localhost:${PORT}`);
  console.error(`Web interface: http://localhost:${PORT}`);
  console.error(`API available at: http://localhost:${PORT}/api`);
});

// MCPサーバーの起動
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});

// クリーンアップ
process.on("SIGINT", () => {
  console.error("\nShutting down...");
  httpServer.close();
  process.exit(0);
});
