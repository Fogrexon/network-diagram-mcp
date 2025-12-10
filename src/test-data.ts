#!/usr/bin/env node

/**
 * テストデータを流し込むスクリプト
 * サーバーが起動している状態で実行してください
 */

import * as readline from 'readline';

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

// ダイアグラムパターン1: Webアプリケーションアーキテクチャ
const webAppArchitecture: Diagram = {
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

// ダイアグラムパターン2: マイクロサービスアーキテクチャ
const microservicesArchitecture: Diagram = {
  nodes: [
    { id: 'gateway', label: 'API Gateway' },
    { id: 'auth', label: '認証サービス' },
    { id: 'user', label: 'ユーザーサービス' },
    { id: 'order', label: '注文サービス' },
    { id: 'payment', label: '決済サービス' },
    { id: 'inventory', label: '在庫サービス' },
    { id: 'notification', label: '通知サービス' },
    { id: 'eventbus', label: 'イベントバス' },
    { id: 'service-mesh', label: 'サービスメッシュ' },
  ],
  edges: [
    { from: 'gateway', to: 'auth', label: 'JWT検証' },
    { from: 'gateway', to: 'user', label: 'REST' },
    { from: 'gateway', to: 'order', label: 'REST' },
    { from: 'order', to: 'payment', label: 'gRPC' },
    { from: 'order', to: 'inventory', label: 'gRPC' },
    { from: 'payment', to: 'eventbus', label: 'Publish' },
    { from: 'order', to: 'eventbus', label: 'Publish' },
    { from: 'eventbus', to: 'notification', label: 'Subscribe' },
    { from: 'service-mesh', to: 'user', label: 'トラフィック管理' },
    { from: 'service-mesh', to: 'order', label: 'トラフィック管理' },
    { from: 'service-mesh', to: 'payment', label: 'トラフィック管理' },
  ],
};

// ダイアグラムパターン3: データパイプライン
const dataPipeline: Diagram = {
  nodes: [
    { id: 'source1', label: 'データソース1 (API)' },
    { id: 'source2', label: 'データソース2 (DB)' },
    { id: 'source3', label: 'データソース3 (ファイル)' },
    { id: 'ingestion', label: 'データ取込' },
    { id: 'raw', label: 'Raw Data Lake' },
    { id: 'transform', label: 'ETL処理' },
    { id: 'warehouse', label: 'Data Warehouse' },
    { id: 'ml', label: '機械学習モデル' },
    { id: 'analytics', label: '分析ツール' },
    { id: 'dashboard', label: 'ダッシュボード' },
  ],
  edges: [
    { from: 'source1', to: 'ingestion', label: 'REST API' },
    { from: 'source2', to: 'ingestion', label: 'CDC' },
    { from: 'source3', to: 'ingestion', label: 'S3' },
    { from: 'ingestion', to: 'raw', label: 'Batch' },
    { from: 'raw', to: 'transform', label: 'Spark Job' },
    { from: 'transform', to: 'warehouse', label: 'Load' },
    { from: 'warehouse', to: 'ml', label: 'Training Data' },
    { from: 'warehouse', to: 'analytics', label: 'Query' },
    { from: 'analytics', to: 'dashboard', label: 'Visualization' },
    { from: 'ml', to: 'dashboard', label: '予測結果' },
  ],
};

// ダイアグラムパターン4: CI/CDパイプライン
const cicdPipeline: Diagram = {
  nodes: [
    { id: 'git', label: 'Git Repository' },
    { id: 'ci', label: 'CI Server' },
    { id: 'build', label: 'ビルド' },
    { id: 'test', label: 'テスト実行' },
    { id: 'scan', label: 'セキュリティスキャン' },
    { id: 'artifact', label: 'アーティファクトリポジトリ' },
    { id: 'staging', label: 'ステージング環境' },
    { id: 'approval', label: '承認プロセス' },
    { id: 'production', label: '本番環境' },
    { id: 'monitoring', label: 'モニタリング' },
  ],
  edges: [
    { from: 'git', to: 'ci', label: 'Webhook' },
    { from: 'ci', to: 'build', label: 'Trigger' },
    { from: 'build', to: 'test', label: 'Artifact' },
    { from: 'test', to: 'scan', label: 'Success' },
    { from: 'scan', to: 'artifact', label: 'Upload' },
    { from: 'artifact', to: 'staging', label: 'Deploy' },
    { from: 'staging', to: 'approval', label: 'テスト完了' },
    { from: 'approval', to: 'production', label: 'Deploy' },
    { from: 'production', to: 'monitoring', label: 'Metrics' },
    { from: 'monitoring', to: 'git', label: 'Alert → Issue' },
  ],
};

// ダイアグラムパターン5: クラウドインフラストラクチャ
const cloudInfrastructure: Diagram = {
  nodes: [
    { id: 'internet', label: 'インターネット' },
    { id: 'cloudflare', label: 'Cloudflare' },
    { id: 'alb', label: 'ALB' },
    { id: 'ecs1', label: 'ECSタスク1' },
    { id: 'ecs2', label: 'ECSタスク2' },
    { id: 's3', label: 'S3バケット' },
    { id: 'rds', label: 'RDS (PostgreSQL)' },
    { id: 'elasticache', label: 'ElastiCache' },
    { id: 'lambda', label: 'Lambda関数' },
    { id: 'sqs', label: 'SQSキュー' },
    { id: 'cloudwatch', label: 'CloudWatch' },
  ],
  edges: [
    { from: 'internet', to: 'cloudflare', label: 'HTTPS' },
    { from: 'cloudflare', to: 'alb', label: 'HTTPS' },
    { from: 'alb', to: 'ecs1', label: 'HTTP' },
    { from: 'alb', to: 'ecs2', label: 'HTTP' },
    { from: 'ecs1', to: 'rds', label: 'SQL' },
    { from: 'ecs2', to: 'rds', label: 'SQL' },
    { from: 'ecs1', to: 'elasticache', label: 'Redis' },
    { from: 'ecs1', to: 's3', label: 'S3 API' },
    { from: 'ecs1', to: 'sqs', label: 'SendMessage' },
    { from: 'sqs', to: 'lambda', label: 'Trigger' },
    { from: 'lambda', to: 'rds', label: 'SQL' },
    { from: 'cloudwatch', to: 'ecs1', label: 'ログ収集' },
    { from: 'cloudwatch', to: 'lambda', label: 'ログ収集' },
  ],
};

// ダイアグラムパターン6: シンプルな3層アーキテクチャ
const simpleThreeTier: Diagram = {
  nodes: [
    { id: 'browser', label: 'Webブラウザ' },
    { id: 'frontend', label: 'フロントエンド (React)' },
    { id: 'backend', label: 'バックエンド (Node.js)' },
    { id: 'database', label: 'データベース (MySQL)' },
  ],
  edges: [
    { from: 'browser', to: 'frontend', label: 'HTTPS' },
    { from: 'frontend', to: 'backend', label: 'REST API' },
    { from: 'backend', to: 'database', label: 'SQL' },
  ],
};

// 全パターンの定義
const patterns: Record<string, { name: string; diagram: Diagram }> = {
  'webapp': { name: 'Webアプリケーションアーキテクチャ', diagram: webAppArchitecture },
  'microservices': { name: 'マイクロサービスアーキテクチャ', diagram: microservicesArchitecture },
  'datapipeline': { name: 'データパイプライン', diagram: dataPipeline },
  'cicd': { name: 'CI/CDパイプライン', diagram: cicdPipeline },
  'cloud': { name: 'クラウドインフラストラクチャ', diagram: cloudInfrastructure },
  'simple': { name: 'シンプルな3層アーキテクチャ', diagram: simpleThreeTier },
};

// Enterキーの入力を待つ関数
function waitForEnter(message: string): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(message, () => {
      rl.close();
      resolve();
    });
  });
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

  // コマンドライン引数からパターンを取得
  const args = process.argv.slice(2);
  const patternKey = args[0];

  // 特定のパターンが指定された場合は、そのパターンのみ表示
  if (patternKey && patterns[patternKey]) {
    const pattern = patterns[patternKey];
    console.log(`--- ${pattern.name} ---\n`);
    await setDiagram(pattern.diagram);
    console.log('\n=== 完了 ===');
    console.log('\nWebインターフェースで確認: http://localhost:3000');
    console.log('APIで確認: curl http://localhost:3000/api/diagram\n');
    return;
  }

  // パターンが指定されていない場合は対話モード
  if (!patternKey) {
    console.log('対話モード: Enterキーで次のパターンに切り替わります');
    console.log('終了するには Ctrl+C を押してください\n');

    const patternEntries = Object.entries(patterns);
    let currentIndex = 0;

    while (true) {
      const [key, pattern] = patternEntries[currentIndex];
      console.log(`\n[${ currentIndex + 1}/${patternEntries.length}] --- ${pattern.name} ---\n`);
      await setDiagram(pattern.diagram);

      currentIndex = (currentIndex + 1) % patternEntries.length;

      if (currentIndex === 0) {
        await waitForEnter('\nEnterキーで最初から繰り返す (Ctrl+Cで終了): ');
      } else {
        await waitForEnter('\nEnterキーで次のパターンへ (Ctrl+Cで終了): ');
      }
    }
  }

  // 不明なパターンの場合
  console.error(`✗ 不明なパターン: ${patternKey}\n`);
  console.log('利用可能なパターン:');
  Object.entries(patterns).forEach(([key, pattern]) => {
    console.log(`  ${key.padEnd(15)} - ${pattern.name}`);
  });
  console.log('\n使用例:');
  console.log('  npm run test-data              # 対話モード（Enterで切り替え）');
  console.log('  npm run test-data webapp       # Webアプリケーション');
  console.log('  npm run test-data microservices # マイクロサービス');
  console.log('  npm run test-data simple       # シンプルな3層');
  process.exit(1);
}

main().catch(error => {
  console.error('エラーが発生しました:', error);
  process.exit(1);
});
