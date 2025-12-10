// APIベースURL
const API_BASE = '/api';

// SVG要素とサイズ
const svg = d3.select('#diagram');
const width = window.innerWidth;
const height = window.innerHeight;

svg.attr('width', width).attr('height', height);

// 矢印マーカーの定義
svg.append('defs').append('marker')
    .attr('id', 'arrowhead')
    .attr('viewBox', '0 -5 10 10')
    .attr('refX', 10)
    .attr('refY', 0)
    .attr('markerWidth', 6)
    .attr('markerHeight', 6)
    .attr('orient', 'auto')
    .append('path')
    .attr('d', 'M0,-5L10,0L0,5')
    .attr('class', 'arrow');

// テキストサイズ計算用の一時的なテキスト要素
const textMeasure = svg.append('text').attr('visibility', 'hidden');

// グラフコンテナ（ズーム用）
const g = svg.append('g');

// ズーム機能
const zoom = d3.zoom()
    .scaleExtent([0.1, 4])
    .on('zoom', (event) => {
        g.attr('transform', event.transform);
    });

svg.call(zoom);

// Force simulation
const simulation = d3.forceSimulation()
    .force('link', d3.forceLink().id(d => d.id).distance(250))
    .force('charge', d3.forceManyBody().strength(-600))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide().radius(d => Math.max(d.width || 100, d.height || 40) / 2 + 10));

// グラフデータ
let graphData = {
    nodes: [],
    links: []
};

// 前回のデータのハッシュ（変更検出用）
let lastDataHash = '';

// データのハッシュを計算
function computeDataHash(data) {
    // ノードID・ラベルとエッジの組み合わせから簡易ハッシュを生成
    const nodeIds = data.nodes.map(n => `${n.id}:${n.label}`).sort().join(',');
    const edgeIds = data.edges.map(e => `${e.from}-${e.to}-${e.label || ''}`).sort().join(',');
    return `${nodeIds}|${edgeIds}`;
}

// リンク要素
let link = g.append('g')
    .attr('class', 'links')
    .selectAll('line');

// リンクラベル要素
let linkLabel = g.append('g')
    .attr('class', 'link-labels')
    .selectAll('text');

// ノード要素
let node = g.append('g')
    .attr('class', 'nodes')
    .selectAll('g');

// ダイアグラムデータの取得
async function fetchDiagram() {
    try {
        const response = await fetch(`${API_BASE}/diagram`);
        const data = await response.json();

        // データが変更されたかチェック
        const newHash = computeDataHash(data);
        if (newHash !== lastDataHash) {
            lastDataHash = newHash;
            updateGraph(data);
        }
    } catch (error) {
        console.error('Failed to fetch diagram:', error);
    }
}

// グラフの更新
function updateGraph(data) {
    // データが空の場合
    if (!data.nodes || data.nodes.length === 0) {
        graphData = { nodes: [], links: [] };
        updateD3Elements();
        return;
    }

    // ノードデータの準備（既存のノードの位置を保持）
    const nodeMap = new Map(graphData.nodes.map(n => [n.id, n]));
    graphData.nodes = data.nodes.map(n => {
        const existing = nodeMap.get(n.id);
        if (existing) {
            // 既存のノードは位置を保持
            return { ...n, x: existing.x, y: existing.y, vx: existing.vx, vy: existing.vy };
        } else {
            // 新しいノードは指定された座標、または中心付近に配置
            return {
                ...n,
                x: n.x !== undefined ? n.x : width / 2 + (Math.random() - 0.5) * 100,
                y: n.y !== undefined ? n.y : height / 2 + (Math.random() - 0.5) * 100
            };
        }
    });

    // リンクデータの準備
    graphData.links = data.edges.map(e => ({
        source: e.from,
        target: e.to,
        label: e.label
    }));

    updateD3Elements();
}

// D3要素の更新
function updateD3Elements() {
    // リンクの更新
    link = link.data(graphData.links, d => `${d.source.id || d.source}-${d.target.id || d.target}`);
    link.exit().remove();

    const linkEnter = link.enter().append('line')
        .attr('class', 'link')
        .attr('marker-end', 'url(#arrowhead)');

    link = linkEnter.merge(link);

    // リンクラベルの更新
    linkLabel = linkLabel.data(graphData.links.filter(d => d.label), d => `${d.source.id || d.source}-${d.target.id || d.target}`);
    linkLabel.exit().remove();

    const linkLabelEnter = linkLabel.enter().append('text')
        .attr('class', 'link-label')
        .text(d => d.label);

    linkLabel = linkLabelEnter.merge(linkLabel);

    // ノードの更新
    node = node.data(graphData.nodes, d => d.id);
    node.exit().remove();

    const nodeEnter = node.enter().append('g')
        .attr('class', 'node')
        .call(d3.drag()
            .on('start', dragStarted)
            .on('drag', dragged)
            .on('end', dragEnded));

    // 各ノードに対して矩形とテキストを追加
    nodeEnter.each(function(d) {
        const nodeGroup = d3.select(this);

        // テキストの幅を計算
        textMeasure.text(d.label).style('font-size', '14px').style('font-weight', 'bold');
        const textWidth = textMeasure.node().getBBox().width;

        // 矩形のサイズを計算（パディングを追加）
        const padding = 20;
        const rectWidth = textWidth + padding * 2;
        const rectHeight = 40;

        // ノードのサイズを保存（衝突検出用）
        d.width = rectWidth;
        d.height = rectHeight;

        // 角丸矩形を追加（中心が(0,0)になるように配置）
        nodeGroup.append('rect')
            .attr('width', rectWidth)
            .attr('height', rectHeight)
            .attr('x', -rectWidth / 2)
            .attr('y', -rectHeight / 2)
            .attr('rx', 8)
            .attr('ry', 8);

        // ノードのラベル（中央に配置）
        nodeGroup.append('text')
            .attr('class', 'node-label')
            .text(d.label);

        // ノードのID（下に表示）
        nodeGroup.append('text')
            .attr('class', 'node-id')
            .attr('dy', rectHeight / 2 + 15)
            .text(d.id);
    });

    node = nodeEnter.merge(node);

    // Simulationの更新
    simulation.nodes(graphData.nodes);
    simulation.force('link').links(graphData.links);
    simulation.alpha(0.3).restart();
}

// 矩形の端との交点を計算する関数
function getRectEdgePoint(centerX, centerY, width, height, targetX, targetY) {
    const dx = targetX - centerX;
    const dy = targetY - centerY;

    if (dx === 0 && dy === 0) {
        return { x: centerX, y: centerY };
    }

    const halfWidth = width / 2;
    const halfHeight = height / 2;

    // 角度を計算
    const angle = Math.atan2(dy, dx);

    // 矩形の辺との交点を計算
    const tanAngle = Math.tan(angle);
    const absTanAngle = Math.abs(tanAngle);

    let x, y;

    // 左右の辺と交差するか、上下の辺と交差するかを判定
    if (absTanAngle <= halfHeight / halfWidth) {
        // 左右の辺と交差
        x = dx > 0 ? halfWidth : -halfWidth;
        y = x * tanAngle;
    } else {
        // 上下の辺と交差
        y = dy > 0 ? halfHeight : -halfHeight;
        x = y / tanAngle;
    }

    return {
        x: centerX + x,
        y: centerY + y
    };
}

// Tick関数（アニメーション）
simulation.on('tick', () => {
    link.attr('x1', d => {
        const sourceWidth = d.source.width || 100;
        const sourceHeight = d.source.height || 40;
        const point = getRectEdgePoint(
            d.source.x, d.source.y,
            sourceWidth, sourceHeight,
            d.target.x, d.target.y
        );
        return point.x;
    })
    .attr('y1', d => {
        const sourceWidth = d.source.width || 100;
        const sourceHeight = d.source.height || 40;
        const point = getRectEdgePoint(
            d.source.x, d.source.y,
            sourceWidth, sourceHeight,
            d.target.x, d.target.y
        );
        return point.y;
    })
    .attr('x2', d => {
        const targetWidth = d.target.width || 100;
        const targetHeight = d.target.height || 40;
        const point = getRectEdgePoint(
            d.target.x, d.target.y,
            targetWidth, targetHeight,
            d.source.x, d.source.y
        );
        return point.x;
    })
    .attr('y2', d => {
        const targetWidth = d.target.width || 100;
        const targetHeight = d.target.height || 40;
        const point = getRectEdgePoint(
            d.target.x, d.target.y,
            targetWidth, targetHeight,
            d.source.x, d.source.y
        );
        return point.y;
    });

    linkLabel
        .attr('x', d => (d.source.x + d.target.x) / 2)
        .attr('y', d => (d.source.y + d.target.y) / 2);

    node.attr('transform', d => `translate(${d.x},${d.y})`);
});

// ドラッグハンドラ
function dragStarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
}

function dragged(event, d) {
    d.fx = event.x;
    d.fy = event.y;
}

function dragEnded(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
}

// ウィンドウリサイズ対応
window.addEventListener('resize', () => {
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;

    svg.attr('width', newWidth).attr('height', newHeight);

    simulation.force('center', d3.forceCenter(newWidth / 2, newHeight / 2));
    simulation.alpha(0.3).restart();
});

// 定期的に更新
setInterval(fetchDiagram, 2000);

// 初期ロード
fetchDiagram();
