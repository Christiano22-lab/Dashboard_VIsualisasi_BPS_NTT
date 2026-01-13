/**
 * D3.js Chart Rendering Functions
 * Handles rendering of various chart types using D3.js
 *
 * Note: This file requires D3.js and CHART_CONFIG to be loaded first
 */

function getChartConfig() {
    if (typeof CHART_CONFIG !== 'undefined') return CHART_CONFIG;
    return {
        COLORS: {
            PRIMARY: '#003D7A',
            SECONDARY: '#4FC3F7',
            SUCCESS: '#4CAF50',
            WARNING: '#FF9800',
            DANGER: '#F44336',
            CHART_COLORS: ['#003D7A','#4FC3F7','#4CAF50','#FF9800','#9C27B0','#2196F3','#F44336']
        },
        DIMENSIONS: { WIDTH:800, HEIGHT:400, MARGIN:{ top:20, right:30, bottom:40, left:60 } }
    };
}

function createLineChart(container, data, options = {}) {
    if (!container || !data || !data.labels || !data.values) return;
    if (typeof d3 === 'undefined') return;
    const config = getChartConfig();
    container.innerHTML = '';
    const margin = options.margin || config.DIMENSIONS.MARGIN;
    const width = (options.width || container.clientWidth || config.DIMENSIONS.WIDTH) - margin.left - margin.right;
    const height = (options.height || container.clientHeight || config.DIMENSIONS.HEIGHT) - margin.top - margin.bottom;
    const svg = d3.select(container).append('svg').attr('width', width + margin.left + margin.right).attr('height', height + margin.top + margin.bottom);
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
    const xScale = d3.scalePoint().domain(data.labels).range([0, width]).padding(0.1);
    const yScale = d3.scaleLinear().domain([0, d3.max(data.values) * 1.1]).nice().range([height, 0]);
    const line = d3.line().x((d,i) => xScale(data.labels[i])).y(d => yScale(d)).curve(d3.curveMonotoneX);
    g.append('g').attr('transform', `translate(0,${height})`).call(d3.axisBottom(xScale)).selectAll('text').style('text-anchor','end').attr('dx','-.8em').attr('dy','.15em').attr('transform','rotate(-45)');
    g.append('g').call(d3.axisLeft(yScale));
    g.append('path').datum(data.values).attr('fill','none').attr('stroke', options.color || config.COLORS.PRIMARY).attr('stroke-width',2.5).attr('d', line);
    g.selectAll('.dot').data(data.values).enter().append('circle').attr('class','dot').attr('cx',(d,i) => xScale(data.labels[i])).attr('cy', d => yScale(d)).attr('r',4).attr('fill', options.color || config.COLORS.PRIMARY).on('mouseover', function(event, d){ d3.select(this).attr('r',6); showTooltip(event, data.labels[data.values.indexOf(d)], d); }).on('mouseout', function(){ d3.select(this).attr('r',4); hideTooltip(); });
}

function createMultiLineChart(container, data, options = {}) {
    if (!container || !data || !data.labels || !data.datasets) return;
    if (typeof d3 === 'undefined') return;
    const config = getChartConfig();
    container.innerHTML = '';
    const margin = options.margin || config.DIMENSIONS.MARGIN;
    const width = (options.width || container.clientWidth || config.DIMENSIONS.WIDTH) - margin.left - margin.right;
    const height = (options.height || container.clientHeight || config.DIMENSIONS.HEIGHT) - margin.top - margin.bottom;
    const svg = d3.select(container).append('svg').attr('width', width + margin.left + margin.right).attr('height', height + margin.top + margin.bottom);
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
    const xScale = d3.scalePoint().domain(data.labels).range([0, width]).padding(0.1);
    const allValues = data.datasets.flatMap(d => d.values);
    const yScale = d3.scaleLinear().domain([0, d3.max(allValues) * 1.1]).nice().range([height,0]);
    const line = d3.line().x((d,i) => xScale(data.labels[i])).y(d => yScale(d)).curve(d3.curveMonotoneX);
    g.append('g').attr('transform', `translate(0,${height})`).call(d3.axisBottom(xScale)).selectAll('text').style('text-anchor','end').attr('dx','-.8em').attr('dy','.15em').attr('transform','rotate(-45)');
    g.append('g').call(d3.axisLeft(yScale));
    data.datasets.forEach((dataset, index) => {
        g.append('path').datum(dataset.values).attr('fill','none').attr('stroke', dataset.color || config.COLORS.CHART_COLORS[index % config.COLORS.CHART_COLORS.length]).attr('stroke-width',2.5).attr('d', line);
        g.selectAll(`.dot-${index}`).data(dataset.values).enter().append('circle').attr('class',`dot-${index}`).attr('cx',(d,i) => xScale(data.labels[i])).attr('cy', d => yScale(d)).attr('r',4).attr('fill', dataset.color || config.COLORS.CHART_COLORS[index % config.COLORS.CHART_COLORS.length]).on('mouseover', function(event,d,i){ d3.select(this).attr('r',6); showTooltip(event, `${dataset.label}: ${data.labels[i] || 'Data'}`, d); }).on('mouseout', function(){ d3.select(this).attr('r',4); hideTooltip(); });
    });
}

function createBarChart(container, data, options = {}) {
    if (!container || !data || !data.labels || !data.values) return;
    if (typeof d3 === 'undefined') return;
    const config = getChartConfig();
    container.innerHTML = '';
    const margin = options.margin || config.DIMENSIONS.MARGIN;
    const width = (options.width || container.clientWidth || config.DIMENSIONS.WIDTH) - margin.left - margin.right;
    const height = (options.height || container.clientHeight || config.DIMENSIONS.HEIGHT) - margin.top - margin.bottom;
    const svg = d3.select(container).append('svg').attr('width', width + margin.left + margin.right).attr('height', height + margin.top + margin.bottom);
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
    const xScale = d3.scaleBand().domain(data.labels).range([0,width]).padding(0.2);
    const yScale = d3.scaleLinear().domain([0, d3.max(data.values) * 1.1]).nice().range([height,0]);
    g.append('g').attr('transform', `translate(0,${height})`).call(d3.axisBottom(xScale)).selectAll('text').style('text-anchor','end').attr('dx','-.8em').attr('dy','.15em').attr('transform','rotate(-45)');
    g.append('g').call(d3.axisLeft(yScale));
    g.selectAll('.bar').data(data.values).enter().append('rect').attr('class','bar').attr('x',(d,i) => xScale(data.labels[i])).attr('width', xScale.bandwidth()).attr('y', d => yScale(d)).attr('height', d => height - yScale(d)).attr('fill', options.color || config.COLORS.PRIMARY).on('mouseover', function(event,d){ d3.select(this).attr('fill', config.COLORS.SECONDARY); showTooltip(event, data.labels[data.values.indexOf(d)], d); }).on('mouseout', function(){ d3.select(this).attr('fill', options.color || config.COLORS.PRIMARY); hideTooltip(); });
}

function createPieChart(container, data, options = {}) {
    if (!container || !data || !data.labels || !data.values) return;
    if (typeof d3 === 'undefined') return;
    const config = getChartConfig();
    container.innerHTML = '';
    const width = options.width || container.clientWidth || 400;
    const height = options.height || container.clientHeight || 400;
    const radius = Math.min(width, height) / 2 - 40;
    const svg = d3.select(container).append('svg').attr('width', width).attr('height', height).append('g').attr('transform', `translate(${width/2}, ${height/2})`);
    const color = d3.scaleOrdinal().domain(data.labels).range(config.COLORS.CHART_COLORS);
    const pie = d3.pie().value(d => d.value).sort(null);
    const arc = d3.arc().innerRadius(0).outerRadius(radius);
    const data_ready = pie(data.labels.map((label,i) => ({ label, value: data.values[i] })));
    svg.selectAll('path').data(data_ready).enter().append('path').attr('d', arc).attr('fill', d => color(d.data.label)).attr('stroke','white').attr('stroke-width',2).on('mouseover', function(event,d){ d3.select(this).attr('opacity',0.8); showTooltip(event, d.data.label, d.data.value); }).on('mouseout', function(){ d3.select(this).attr('opacity',1); hideTooltip(); });
}

function showTooltip(event, label, value) {
    const tooltip = document.getElementById('tooltip'); if (!tooltip) return;
    tooltip.innerHTML = `<strong>${label}</strong><br/>Nilai: ${formatNumber(value)}`;
    const tooltipWidth = 200; const tooltipHeight = 60; const padding = 10;
    let left = event.pageX + padding; let top = event.pageY - padding;
    if (left + tooltipWidth > window.innerWidth) left = event.pageX - tooltipWidth - padding;
    if (top + tooltipHeight > window.innerHeight) top = event.pageY - tooltipHeight - padding;
    if (left < 0) left = padding; if (top < 0) top = padding;
    tooltip.style.left = left + 'px'; tooltip.style.top = top + 'px'; tooltip.classList.add('show');
}

function hideTooltip(){ const tooltip = document.getElementById('tooltip'); if (!tooltip) return; tooltip.classList.remove('show'); }

function createMiniChart(container, data, chartType = 'line') {
    if (!container || !data) return; if (typeof d3 === 'undefined') return;
    const config = getChartConfig(); const colors = config.COLORS; container.innerHTML = '';
    const width = container.clientWidth || 250; const height = 180; const margin = { top: 10, right: 10, bottom: 20, left: 30 };
    const svg = d3.select(container).append('svg').attr('width', width).attr('height', height);
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
    const chartWidth = width - margin.left - margin.right; const chartHeight = height - margin.top - margin.bottom;
    if (chartType === 'line' && data.values) {
        const xScale = d3.scalePoint().domain(data.labels || []).range([0, chartWidth]).padding(0.1);
        const yScale = d3.scaleLinear().domain([0, d3.max(data.values) * 1.1]).nice().range([chartHeight,0]);
        const line = d3.line().x((d,i) => xScale((data.labels || [])[i])).y(d => yScale(d)).curve(d3.curveMonotoneX);
        g.append('path').datum(data.values).attr('fill','none').attr('stroke', colors.PRIMARY).attr('stroke-width',2).attr('d', line);
        g.selectAll('.dot').data(data.values).enter().append('circle').attr('cx',(d,i)=>xScale((data.labels||[])[i])).attr('cy', d => yScale(d)).attr('r',2.5).attr('fill', colors.PRIMARY);
    } else if (chartType === 'bar' && data.values) {
        const xScale = d3.scaleBand().domain(data.labels || []).range([0,chartWidth]).padding(0.3);
        const yScale = d3.scaleLinear().domain([0, d3.max(data.values) * 1.1]).nice().range([chartHeight,0]);
        g.selectAll('.bar').data(data.values).enter().append('rect').attr('x',(d,i)=>xScale((data.labels||[])[i])).attr('width', xScale.bandwidth()).attr('y', d => yScale(d)).attr('height', d => chartHeight - yScale(d)).attr('fill', colors.PRIMARY);
    } else if (chartType === 'pie' && data.values) {
        const radius = Math.min(chartWidth, chartHeight)/2 - 10; const pie = d3.pie().value(d => d.value).sort(null); const arc = d3.arc().innerRadius(0).outerRadius(radius); const color = d3.scaleOrdinal().range(colors.CHART_COLORS);
        const pieData = pie((data.labels||[]).map((label,i)=>({label, value:data.values[i]})));
        g.attr('transform', `translate(${chartWidth/2}, ${chartHeight/2})`);
        g.selectAll('path').data(pieData).enter().append('path').attr('d', arc).attr('fill', d => color(d.data.label)).attr('stroke','white').attr('stroke-width',1);
    }
}
