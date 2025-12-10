#!/usr/bin/env node

/**
 * テストデータを流し込むスクリプト
 * サーバーが起動している状態で実行してください
 */

const API_BASE = process.env.API_BASE || 'http://localhost:3000/api';

interface Node {
  id: string;
  label: string;
  x: number;
  y: number;
}

interface Edge {
  from: string;
  to: string;
  label?: string;
}

async function addNode(node: Node): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/diagram/node`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(node),
    });

    if (!response.ok) {
      throw new Error(`Failed to add node: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`✓ ノード追加: ${node.label} (${node.id})`);
  } catch (error) {
    console.error(`✗ ノード追加失敗: ${node.label}`, error);
  }
}

async function addEdge(edge: Edge): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/diagram/edge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(edge),
    });

    if (!response.ok) {
      throw new Error(`Failed to add edge: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`✓ エッジ追加: ${edge.from} -> ${edge.to}${edge.label ? ` (${edge.label})` : ''}`);
  } catch (error) {
    console.error(`✗ エッジ追加失敗: ${edge.from} -> ${edge.to}`, error);
  }
}

async function clearDiagram(): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/diagram`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`Failed to clear diagram: ${response.statusText}`);
    }

    console.log('✓ ダイアグラムをクリアしました');
  } catch (error) {
    console.error('✗ ダイアグラムのクリアに失敗', error);
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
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

  // 既存のダイアグラムをクリア
  await clearDiagram();
  await sleep(100);

  console.log('\n--- Webアプリケーションアーキテクチャ ---\n');

  // ノードを追加
  const nodes: Node[] = [
    { id: 'client', label: 'ブラウザ', x: 100, y: 300 },
    { id: 'cdn', label: 'CDN', x: 250, y: 150 },
    { id: 'lb', label: 'ロードバランサー', x: 250, y: 300 },
    { id: 'web1', label: 'Webサーバー1', x: 400, y: 200 },
    { id: 'web2', label: 'Webサーバー2', x: 400, y: 400 },
    { id: 'cache', label: 'Redis Cache', x: 550, y: 150 },
    { id: 'app', label: 'APIサーバー', x: 550, y: 300 },
    { id: 'db-primary', label: 'DB (Primary)', x: 700, y: 250 },
    { id: 'db-replica', label: 'DB (Replica)', x: 700, y: 400 },
    { id: 'queue', label: 'メッセージキュー', x: 550, y: 500 },
    { id: 'worker', label: 'バックグラウンドワーカー', x: 700, y: 550 },
  ];

  for (const node of nodes) {
    await addNode(node);
    await sleep(50);
  }

  console.log('\n');

  // エッジを追加
  const edges: Edge[] = [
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
  ];

  for (const edge of edges) {
    await addEdge(edge);
    await sleep(50);
  }

  console.log('\n=== 完了 ===');
  console.log('\nWebインターフェースで確認: http://localhost:3000');
  console.log('APIで確認: curl http://localhost:3000/api/diagram\n');
}

main().catch(error => {
  console.error('エラーが発生しました:', error);
  process.exit(1);
});
