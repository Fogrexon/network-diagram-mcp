#!/usr/bin/env node

/**
 * テストデータを流し込むスクリプト
 * サーバーが起動している状態で実行してください
 */

const API_BASE = process.env.API_BASE || 'http://localhost:3000/api';

interface Node {
  id: string;
  label: string;
  x?: number;
  y?: number;
}

interface Edge {
  from: string;
  to: string;
  label?: string;
}

interface Diagram {
  nodes: Node[];
  edges: Edge[];
}

async function setDiagram(diagram: Diagram): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/diagram`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(diagram),
    });

    if (!response.ok) {
      throw new Error(`Failed to set diagram: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`✓ ダイアグラムを設定しました: ${data.nodes}個のノード、${data.edges}個のエッジ`);
  } catch (error) {
    console.error(`✗ ダイアグラム設定失敗:`, error);
    throw error;
  }
}

async function main() {
  console.log('=== ネットワークダイアグラム テストデータ投入 ===\n');

  // サーバーが起動しているか確認
  try {
    const healthResponse = await fetch(`${API_BASE}/health`);
    if (!healthResponse.ok) {
      throw new Error('Server is not responding');
    }
    console.log('✓ サーバー接続確認\n');
  } catch (error) {
    console.error('✗ サーバーに接続できません。先にサーバーを起動してください。');
    console.error('  起動コマンド: npm start\n');
    process.exit(1);
  }

  console.log('--- Webアプリケーションアーキテクチャ ---\n');

  // ダイアグラム全体を定義
  const diagram: Diagram = {
    nodes: [
      { id: 'client', label: 'ブラウザ' },
      { id: 'cdn', label: 'CDN' },
      { id: 'lb', label: 'ロードバランサー' },
      { id: 'web1', label: 'Webサーバー1' },
      { id: 'web2', label: 'Webサーバー2' },
      { id: 'cache', label: 'Redis Cache' },
      { id: 'app', label: 'APIサーバー' },
      { id: 'db-primary', label: 'DB (Primary)' },
      { id: 'db-replica', label: 'DB (Replica)' },
      { id: 'queue', label: 'メッセージキュー' },
      { id: 'worker', label: 'バックグラウンドワーカー' },
    ],
    edges: [
      { from: 'client', to: 'cdn', label: 'HTTPS' },
      { from: 'client', to: 'lb', label: 'HTTPS' },
      { from: 'lb', to: 'web1', label: 'HTTP' },
      { from: 'lb', to: 'web2', label: 'HTTP' },
      { from: 'web1', to: 'cache', label: 'Cache' },
      { from: 'web2', to: 'cache', label: 'Cache' },
      { from: 'web1', to: 'app', label: 'REST API' },
      { from: 'web2', to: 'app', label: 'REST API' },
      { from: 'app', to: 'db-primary', label: 'SQL (Write)' },
      { from: 'app', to: 'db-replica', label: 'SQL (Read)' },
      { from: 'db-primary', to: 'db-replica', label: 'Replication' },
      { from: 'app', to: 'queue', label: 'Publish' },
      { from: 'queue', to: 'worker', label: 'Subscribe' },
      { from: 'worker', to: 'db-primary', label: 'SQL' },
    ],
  };

  // ダイアグラム全体を一度に設定（既存のデータは上書きされる）
  await setDiagram(diagram);

  console.log('\n=== 完了 ===');
  console.log('\nWebインターフェースで確認: http://localhost:3000');
  console.log('APIで確認: curl http://localhost:3000/api/diagram\n');
}

main().catch(error => {
  console.error('エラーが発生しました:', error);
  process.exit(1);
});
