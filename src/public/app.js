// キャンバスとコンテキストの取得
const canvas = document.getElementById('diagram-canvas');
const ctx = canvas.getContext('2d');

// キャンバスのサイズ設定
function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth - 40;
    canvas.height = 600;
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// データストア
let diagramData = {
    nodes: [],
    edges: [],
    lastUpdate: null
};

// カメラ/ビューポートの状態
let camera = {
    x: 0,
    y: 0,
    zoom: 1
};

// マウス操作用
let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

// APIベースURL
const API_BASE = '/api';

// ダイアグラムデータの取得
async function fetchDiagram() {
    try {
        const response = await fetch(`${API_BASE}/diagram`);
        const data = await response.json();
        diagramData = data;
        updateStats();
        drawDiagram();
    } catch (error) {
        console.error('Failed to fetch diagram:', error);
    }
}

// 統計情報の更新
function updateStats() {
    document.getElementById('node-count').textContent = diagramData.nodes.length;
    document.getElementById('edge-count').textContent = diagramData.edges.length;

    if (diagramData.lastUpdate) {
        const date = new Date(diagramData.lastUpdate);
        document.getElementById('last-update').textContent = date.toLocaleString('ja-JP');
    }
}

// ダイアグラムの描画
function drawDiagram() {
    // キャンバスをクリア
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 背景
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // グリッドの描画
    drawGrid();

    // カメラ変換を適用
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // エッジの描画
    diagramData.edges.forEach(edge => {
        drawEdge(edge);
    });

    // ノードの描画
    diagramData.nodes.forEach(node => {
        drawNode(node);
    });

    ctx.restore();
}

// グリッドの描画
function drawGrid() {
    const gridSize = 50 * camera.zoom;
    const offsetX = camera.x % gridSize;
    const offsetY = camera.y % gridSize;

    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;

    // 縦線
    for (let x = offsetX; x < canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    // 横線
    for (let y = offsetY; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// ノードの描画
function drawNode(node) {
    const radius = 30;
    const x = node.x;
    const y = node.y;

    // 影
    ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;

    // ノードの円
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);

    // グラデーション
    const gradient = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
    gradient.addColorStop(0, '#667eea');
    gradient.addColorStop(1, '#764ba2');
    ctx.fillStyle = gradient;
    ctx.fill();

    // 枠線
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 影をリセット
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // ラベルの描画
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.label, x, y);

    // ID（小さく下に表示）
    ctx.fillStyle = '#333';
    ctx.font = '10px sans-serif';
    ctx.fillText(node.id, x, y + radius + 15);
}

// エッジの描画
function drawEdge(edge) {
    const fromNode = diagramData.nodes.find(n => n.id === edge.from);
    const toNode = diagramData.nodes.find(n => n.id === edge.to);

    if (!fromNode || !toNode) return;

    // 矢印の描画
    const dx = toNode.x - fromNode.x;
    const dy = toNode.y - fromNode.y;
    const angle = Math.atan2(dy, dx);
    const length = Math.sqrt(dx * dx + dy * dy);

    // ノードの半径を考慮した開始・終了点
    const radius = 30;
    const startX = fromNode.x + Math.cos(angle) * radius;
    const startY = fromNode.y + Math.sin(angle) * radius;
    const endX = toNode.x - Math.cos(angle) * radius;
    const endY = toNode.y - Math.sin(angle) * radius;

    // 線の描画
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // 矢印の頭
    const arrowLength = 15;
    const arrowAngle = Math.PI / 6;

    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
        endX - arrowLength * Math.cos(angle - arrowAngle),
        endY - arrowLength * Math.sin(angle - arrowAngle)
    );
    ctx.lineTo(
        endX - arrowLength * Math.cos(angle + arrowAngle),
        endY - arrowLength * Math.sin(angle + arrowAngle)
    );
    ctx.closePath();
    ctx.fill();

    // ラベルの描画
    if (edge.label) {
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 3;
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText(edge.label, midX, midY);
        ctx.fillStyle = '#333';
        ctx.fillText(edge.label, midX, midY);
    }
}

// マウスイベントハンドラ
canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;

    camera.x += dx;
    camera.y += dy;

    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    drawDiagram();
});

canvas.addEventListener('mouseup', () => {
    isDragging = false;
});

canvas.addEventListener('mouseleave', () => {
    isDragging = false;
});

// ズーム機能
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();

    const zoomFactor = 1.1;
    const mouseX = e.clientX - canvas.offsetLeft;
    const mouseY = e.clientY - canvas.offsetTop;

    if (e.deltaY < 0) {
        camera.zoom *= zoomFactor;
    } else {
        camera.zoom /= zoomFactor;
    }

    camera.zoom = Math.max(0.1, Math.min(camera.zoom, 3));

    drawDiagram();
});

// 更新ボタン
async function refreshDiagram() {
    await fetchDiagram();
}

// クリアボタン
async function clearDiagram() {
    if (!confirm('ダイアグラムをクリアしますか？')) return;

    try {
        await fetch(`${API_BASE}/diagram`, { method: 'DELETE' });
        await fetchDiagram();
    } catch (error) {
        console.error('Failed to clear diagram:', error);
    }
}

// 定期的に更新
setInterval(fetchDiagram, 2000);

// 初期ロード
fetchDiagram();
