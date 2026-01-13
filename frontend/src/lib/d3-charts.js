import * as d3 from 'd3'

/**
 * Detect if chart is in preview/modal context vs full page
 */
function isPreviewContext(container) {
    // Check if container has preview-related classes or is in modal
    return container.closest('.bg-gray-50') !== null ||
        container.closest('[data-preview]') !== null ||
        container.closest('.modal') !== null
}

function getChartConfig() {
    return {
        COLORS: {
            PRIMARY: '#003D7A',
            SECONDARY: '#4FC3F7',
            CHART_COLORS: [
                '#003D7A',
                '#4FC3F7',
                '#4CAF50',
                '#FF9800',
                '#9C27B0',
                '#2196F3',
                '#F44336',
                '#00BCD4',
                '#8BC34A',
                '#FFC107',
            ],
        },
        DIMENSIONS: {
            WIDTH: 800,
            HEIGHT: 400,
            MARGIN: { top: 20, right: 30, bottom: 60, left: 70 },
        },
    }
}

/**
 * Calculate responsive dimensions based on container and screen size
 */
function getResponsiveDimensions(container, config = {}) {
    const chartConfig = getChartConfig()
    const viewportWidth = window.innerWidth

    // Get container width (fallback to default)
    const containerWidth = container.clientWidth || chartConfig.DIMENSIONS.WIDTH

    // Calculate responsive height based on aspect ratio
    // Use wider aspect ratio for larger screens
    let aspectRatio = viewportWidth >= 1024 ? 0.5 : viewportWidth >= 768 ? 0.6 : 0.7
    const calculatedHeight = containerWidth * aspectRatio

    // Use config height if provided, otherwise use calculated responsive height
    const height = config.height || Math.min(calculatedHeight, 600)

    // Responsive margins based on screen size
    const baseMargin = chartConfig.DIMENSIONS.MARGIN
    let margin

    if (viewportWidth < 640) {
        // Mobile: reduce margins
        margin = {
            top: baseMargin.top,
            right: 20,
            bottom: baseMargin.bottom,
            left: 45,
        }
    } else if (viewportWidth < 1024) {
        // Tablet: medium margins
        margin = {
            top: baseMargin.top,
            right: 25,
            bottom: baseMargin.bottom,
            left: 60,
        }
    } else {
        // Desktop: full margins
        margin = config.margin || baseMargin
    }

    return {
        containerWidth,
        containerHeight: height,
        width: containerWidth - margin.left - margin.right,
        height: height - margin.top - margin.bottom,
        margin,
    }
}

/**
 * LINE CHART – multi-series + zoom/pan + tooltip
 */
function createLineChart(container, data, config = {}) {
    if (!container || !data || !data.labels) return

    const chartConfig = getChartConfig()

    const defaultConfig = {
        colors: config.colors || chartConfig.COLORS.CHART_COLORS,
        showLegend: config.showLegend !== undefined ? config.showLegend : true,
        showGrid: config.showGrid !== undefined ? config.showGrid : true,
        showDots: config.showDots !== undefined ? config.showDots : true,
        smooth: config.smooth !== undefined ? config.smooth : true,
        xAxisLabel: config.xAxisLabel || '',
        yAxisLabel: config.yAxisLabel || '',
        margin: config.margin || chartConfig.DIMENSIONS.MARGIN,
        height: config.height || chartConfig.DIMENSIONS.HEIGHT,
    }

    container.innerHTML = ''

    const labels = data.labels
    const rawDatasets =
        data.datasets && data.datasets.length > 0 ?
        data.datasets : [{ label: 'Data', data: data.values || [] }]

    const datasets = rawDatasets.map(ds => ({
        ...ds,
        data: ds.data.map(v => (typeof v === 'number' ? v : Number(v))),
    }))

    const allValues = datasets
        .flatMap(ds => ds.data)
        .filter(v => !Number.isNaN(v))

    if (!allValues.length) {
        container.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:center;height:400px;color:#999;">Tidak ada data untuk ditampilkan</div>'
        return
    }

    const margin = defaultConfig.margin
    const containerWidth = container.clientWidth || chartConfig.DIMENSIONS.WIDTH
    const containerHeight = defaultConfig.height
    const width = containerWidth - margin.left - margin.right
    const height = containerHeight - margin.top - margin.bottom

    // skala Y dibikin enak + ikutkan 0
    const rawMin = d3.min(allValues)
    const rawMax = d3.max(allValues)
    const domainMin = Math.min(0, rawMin)
    const domainMax = Math.max(0, rawMax)
    const range = domainMax - domainMin || Math.abs(domainMax || 1)
    const pad = range * 0.15

    const yMin = domainMin - pad
    const yMax = domainMax + pad

    const yScale = d3.scaleLinear().domain([yMin, yMax]).nice().range([height, 0])

    // skala X pakai index biar bisa di-zoom
    const xScale = d3
        .scaleLinear()
        .domain([0, labels.length - 1])
        .range([0, width])

    // Calculate dynamic height for legend based on number of rows
    const itemsPerRow = Math.max(1, Math.floor(width / 200))
    const numRows = defaultConfig.showLegend && datasets.length > 1
        ? Math.ceil(datasets.length / itemsPerRow)
        : 0
    const legendHeight = numRows * 22 + 10 // 22px per row + 10px padding

    const svg = d3
        .select(container)
        .append('svg')
        .attr('width', containerWidth)
        .attr('height', containerHeight + legendHeight)

    const g = svg
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`)

    // clip area untuk zoom
    const clipId = `clip-${Math.random().toString(36).slice(2)}`
    g.append('defs')
        .append('clipPath')
        .attr('id', clipId)
        .append('rect')
        .attr('width', width)
        .attr('height', height)
        .attr('x', 0)
        .attr('y', 0)

    const chartArea = g.append('g').attr('clip-path', `url(#${clipId})`)

    // grid
    if (defaultConfig.showGrid) {
        g.append('g')
            .attr('class', 'grid')
            .attr('opacity', 0.1)
            .call(
                d3
                .axisLeft(yScale)
                .tickSize(-width)
                .tickFormat(''),
            )
    }

    // sumbu X
    const xAxisGroup = g
        .append('g')
        .attr('class', 'x-axis')
        .attr('transform', `translate(0,${height})`)

    const drawXAxis = scale => {
        xAxisGroup.call(
            d3
            .axisBottom(scale)
            .ticks(labels.length)
            .tickFormat(i => labels[Math.round(i)] || ''),
        )

        // Style only tick label text nodes so axis label (if any) isn't overwritten
        xAxisGroup.selectAll('.tick text')
            .style('text-anchor', 'end')
            .attr('dx', '-.8em')
            .attr('dy', '.15em')
            .attr('transform', 'rotate(-45)')
            .style('font-size', '11px')
    }

    drawXAxis(xScale)

    if (defaultConfig.xAxisLabel) {
        xAxisGroup
            .append('text')
            .attr('x', width / 2)
            .attr('y', 50)
            .style('text-anchor', 'middle')
            .style('font-size', '12px')
            .style('fill', '#666')
            .text(defaultConfig.xAxisLabel)
    }

    // sumbu Y
    const yAxisGroup = g.append('g').attr('class', 'y-axis').call(d3.axisLeft(yScale).ticks(8))

    if (defaultConfig.yAxisLabel) {
        yAxisGroup
            .append('text')
            .attr('transform', 'rotate(-90)')
            .attr('y', -margin.left + 15)
            .attr('x', -height / 2)
            .attr('dy', '1em')
            .style('text-anchor', 'middle')
            .style('font-size', '12px')
            .style('fill', '#666')
            .text(defaultConfig.yAxisLabel)
    }

    // Detect context and configure tooltip accordingly
    const inPreview = isPreviewContext(container)
    const tooltipParent = inPreview ? d3.select(container) : d3.select('body')
    const positionType = inPreview ? 'absolute' : 'fixed'

    const tooltip = tooltipParent
        .append('div')
        .attr('class', 'line-chart-tooltip')
        .style('position', positionType)
        .style('background', 'rgba(0, 0, 0, 0.8)')
        .style('color', 'white')
        .style('padding', '8px 12px')
        .style('border-radius', '4px')
        .style('font-size', '12px')
        .style('pointer-events', 'none')
        .style('opacity', 0)
        .style('z-index', inPreview ? '1000' : '10000')

    const baseLine = d3
        .line()
        .y(d => yScale(d))
        .curve(defaultConfig.smooth ? d3.curveMonotoneX : d3.curveLinear)

    // Create a separate group for hover paths (NOT clipped, so they can receive events)
    const hoverGroup = g.append('g').attr('class', 'hover-group')

    function updateChart(scaleX) {
        datasets.forEach((dataset, idx) => {
            const color = defaultConfig.colors[idx % defaultConfig.colors.length]
            const classLine = `line-series-${idx}`
            const classDot = `dot-series-${idx}`
            const classHoverPath = `line-hover-path-${idx}`

            const lineGen = baseLine.x((d, i) => scaleX(i))

            // Update the visible line
            const path = chartArea.selectAll(`.${classLine}`).data([dataset.data])
            path
                .join('path')
                .attr('class', classLine)
                .attr('fill', 'none')
                .attr('stroke', color)
                .attr('stroke-width', 2.5)
                .attr('d', lineGen)

            // Create invisible thick hover path (NOT in clipped area)
            const hoverPath = hoverGroup.selectAll(`.${classHoverPath}`).data([dataset.data])
            hoverPath
                .join('path')
                .attr('class', classHoverPath)
                .attr('fill', 'none')
                .attr('stroke', 'transparent')
                .attr('stroke-width', 40)
                .attr('stroke-linecap', 'round')
                .style('pointer-events', 'none')
                .attr('d', lineGen)

            if (defaultConfig.showDots) {
                const dots = chartArea.selectAll(`.${classDot}`).data(dataset.data)
                dots
                    .join('circle')
                    .attr('class', classDot)
                    .attr('cx', (d, i) => scaleX(i))
                    .attr('cy', d => yScale(d))
                    .attr('r', 4.5)
                    .attr('fill', color)
                    .style('pointer-events', 'none')
            }
        })
    }

    // Cleanup tooltip when chart is destroyed
    svg.on('remove', () => {
        tooltip.remove()
    })

    // zoom & pan sumbu X - set this up BEFORE updateChart
    const zoom = d3
        .zoom()
        .scaleExtent([1, 5])
        .translateExtent([
            [0, 0],
            [width, height],
        ])
        .extent([
            [0, 0],
            [width, height],
        ])
        .on('zoom', event => {
            const newX = event.transform.rescaleX(xScale)
            updateChart(newX)
            drawXAxis(newX)
        })

    // Create zoom rect BEFORE updateChart so hover paths are on top
    const zoomRect = g.append('rect')
        .attr('class', 'zoom-rect')
        .attr('width', width)
        .attr('height', height)
        .attr('fill', 'none')
        .attr('pointer-events', 'all')
        .style('cursor', 'crosshair')
        .call(zoom)
        .on('mousemove', function(event) {
            const [mouseX, mouseY] = d3.pointer(event, g.node())

            // Get current scale from zoom transform
            const transform = d3.zoomTransform(this)
            const currentScale = transform.rescaleX(xScale)

            const xIndex = currentScale.invert(mouseX)
            const closestIndex = Math.max(0, Math.min(labels.length - 1, Math.round(xIndex)))

            // Find the closest series to the mouse position
            let closestSeries = null
            let minDistance = Infinity
            const hoverThreshold = 5 // pixels

            datasets.forEach((dataset, idx) => {
                const value = dataset.data[closestIndex]
                const dataY = yScale(value)
                const distance = Math.abs(mouseY - dataY)

                if (distance < minDistance) {
                    minDistance = distance
                    closestSeries = {
                        dataset,
                        idx,
                        value,
                        distance
                    }
                }
            })

            // Only show tooltip if mouse is close enough to a line
            if (closestSeries && minDistance < hoverThreshold) {
                const color = defaultConfig.colors[closestSeries.idx % defaultConfig.colors.length]

                if (inPreview) {
                    // For preview: use clientX/Y relative to container
                    const containerRect = container.getBoundingClientRect()
                    tooltip
                        .style('opacity', 1)
                        .style('left', (event.clientX - containerRect.left + 10) + 'px')
                        .style('top', (event.clientY - containerRect.top - 10) + 'px')
                        .html(
                            `<strong>${labels[closestIndex]}</strong><br>` +
                            `<span style="color:${color}">●</span> ${closestSeries.dataset.label}: ${closestSeries.value.toLocaleString('id-ID')}`
                        )
                } else {
                    // For full page: use pageX/Y
                    tooltip
                        .style('opacity', 1)
                        .style('left', (event.pageX + 10) + 'px')
                        .style('top', (event.pageY - 10) + 'px')
                        .html(
                            `<strong>${labels[closestIndex]}</strong><br>` +
                            `<span style="color:${color}">●</span> ${closestSeries.dataset.label}: ${closestSeries.value.toLocaleString('id-ID')}`
                        )
                }
            } else {
                tooltip.style('opacity', 0)
            }
        })
        .on('mouseleave', function() {
            tooltip.style('opacity', 0)
        })

    updateChart(xScale)

    // legend with wrapping support for many items
    if (defaultConfig.showLegend && datasets.length > 1) {
        const legend = svg
            .append('g')
            .attr(
                'transform',
                `translate(${margin.left}, ${height + margin.top + margin.bottom + 10})`,
            )

        const itemWidth = 200 // Increased from 150 to prevent overlap
        const itemHeight = 22 // Increased from 20 for better spacing
        const itemsPerRow = Math.max(1, Math.floor(width / itemWidth))
        const maxLabelLength = 22 // Maximum characters before truncating

        datasets.forEach((ds, i) => {
            const color = defaultConfig.colors[i % defaultConfig.colors.length]
            const row = Math.floor(i / itemsPerRow)
            const col = i % itemsPerRow
            const xPos = col * itemWidth
            const yPos = row * itemHeight

            const lg = legend.append('g').attr('transform', `translate(${xPos},${yPos})`)

            lg.append('line')
                .attr('x1', 0)
                .attr('x2', 20)
                .attr('y1', 0)
                .attr('y2', 0)
                .attr('stroke', color)
                .attr('stroke-width', 2.5)

            // Truncate long labels to prevent overlap
            const labelText = ds.label.length > maxLabelLength
                ? ds.label.substring(0, maxLabelLength) + '...'
                : ds.label

            lg.append('text')
                .attr('x', 25)
                .attr('y', 4)
                .style('font-size', '11px')
                .style('fill', '#666')
                .text(labelText)
                .append('title') // Add tooltip for full text
                .text(ds.label)
        })
    }
}

/**
 * BAR CHART – grouped bars + tooltip (with responsive width for many bars)
 */
function createBarChart(container, data, config = {}) {
    if (!container || !data || !data.labels) return

    const chartConfig = getChartConfig()
    const defaultConfig = {
        colors: config.colors || chartConfig.COLORS.CHART_COLORS,
        showLegend: config.showLegend !== undefined ? config.showLegend : true,
        showGrid: config.showGrid !== undefined ? config.showGrid : true,
        xAxisLabel: config.xAxisLabel || '',
        yAxisLabel: config.yAxisLabel || '',
    }

    container.innerHTML = ''

    const labels = data.labels
    const rawDatasets =
        data.datasets && data.datasets.length > 0 ?
        data.datasets : [{ label: 'Data', data: data.values || [] }]

    const datasets = rawDatasets.map(ds => ({
        ...ds,
        data: ds.data.map(v => (typeof v === 'number' ? v : Number(v))),
    }))

    const allValues = datasets
        .flatMap(ds => ds.data)
        .filter(v => !Number.isNaN(v))

    if (!allValues.length) {
        container.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:center;height:400px;color:#999;">Tidak ada data untuk ditampilkan</div>'
        return
    }

    // Use responsive dimensions
    const dims = getResponsiveDimensions(container, config)
    const { containerWidth, containerHeight, height, margin } = dims

    // Limit the display width to prevent chart from being too wide
    // This ensures chart stays within viewport even if container is wider
    const maxDisplayWidth = Math.min(containerWidth, typeof window !== 'undefined' ? window.innerWidth - 100 : 1200)
    const displayWidth = maxDisplayWidth - margin.left - margin.right

    // Calculate optimal width based on number of bars
    // Minimum bar width per group to keep bars visible and readable
    const minBarGroupWidth = 20 // minimum width for each label group
    const numDatasets = datasets.length
    const calculatedWidth = labels.length * minBarGroupWidth * Math.max(1, numDatasets * 0.4)

    // Chart content width (will be larger if data needs more space)
    const chartWidth = Math.max(displayWidth, Math.min(calculatedWidth, displayWidth * 2))

    // Create scrollable wrapper
    const wrapper = d3.select(container)
        .append('div')
        .style('width', '100%')
        .style('max-width', '100%')
        .style('overflow-x', 'auto')
        .style('overflow-y', 'hidden')
        .style('-webkit-overflow-scrolling', 'touch')

    // Calculate dynamic height for legend based on number of rows
    const itemsPerRow = Math.max(1, Math.floor(displayWidth / 200))
    const numRows = defaultConfig.showLegend && datasets.length > 1
        ? Math.ceil(datasets.length / itemsPerRow)
        : 0
    const legendHeight = numRows * 22 + 10 // 22px per row + 10px padding

    const svg = wrapper
        .append('svg')
        .attr('width', chartWidth + margin.left + margin.right)
        .attr('height', containerHeight + legendHeight)

    const g = svg
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`)

    const x0 = d3.scaleBand().domain(labels).range([0, chartWidth]).padding(0.2)

    const x1 = d3
        .scaleBand()
        .domain(datasets.map(d => d.label))
        .range([0, x0.bandwidth()])
        .padding(0.05)

    // Handle negative values - include 0 in domain
    const rawMin = d3.min(allValues)
    const rawMax = d3.max(allValues)
    const domainMin = Math.min(0, rawMin)
    const domainMax = Math.max(0, rawMax)
    const range = domainMax - domainMin || Math.abs(domainMax || 1)
    const pad = range * 0.15

    // If all values are positive, keep yMin at 0 (no padding below zero)
    const yMin = rawMin >= 0 ? 0 : domainMin - pad
    const yMax = domainMax + pad
    const hasNegativeValues = rawMin < 0

    const yScale = d3
        .scaleLinear()
        .domain([yMin, yMax])
        .nice()
        .range([height, 0])

    if (defaultConfig.showGrid) {
        g.append('g')
            .attr('class', 'grid')
            .attr('opacity', 0.1)
            .call(
                d3
                .axisLeft(yScale)
                .tickSize(-chartWidth)
                .tickFormat(''),
            )
    }

    // Position xAxis at bottom if there are negative values, otherwise at y=0
    const xAxisPosition = hasNegativeValues ? height : yScale(0)
    const xAxis = g
        .append('g')
        .attr('transform', `translate(0,${xAxisPosition})`)
        .call(d3.axisBottom(x0))

    xAxis
        .selectAll('.tick text')
        .style('text-anchor', 'end')
        .attr('dx', '-.8em')
        .attr('dy', '.15em')
        .attr('transform', 'rotate(-45)')
        .style('font-size', '11px')

    // Add zero line if there are negative values
    if (hasNegativeValues) {
        g.append('line')
            .attr('x1', 0)
            .attr('x2', chartWidth)
            .attr('y1', yScale(0))
            .attr('y2', yScale(0))
            .style('stroke', '#666')
            .style('stroke-width', 1)
            .style('stroke-dasharray', '3,3')
    }

    if (defaultConfig.xAxisLabel) {
        xAxis
            .append('text')
            .attr('x', chartWidth / 2)
            .attr('y', 50)
            .style('text-anchor', 'middle')
            .style('font-size', '12px')
            .style('fill', '#666')
            .text(defaultConfig.xAxisLabel)
    }

    const yAxis = g.append('g').call(d3.axisLeft(yScale).ticks(8))

    if (defaultConfig.yAxisLabel) {
        yAxis
            .append('text')
            .attr('transform', 'rotate(-90)')
            .attr('y', -margin.left + 15)
            .attr('x', -height / 2)
            .attr('dy', '1em')
            .style('text-anchor', 'middle')
            .style('font-size', '12px')
            .style('fill', '#666')
            .text(defaultConfig.yAxisLabel)
    }

    // Detect context and configure tooltip accordingly
    const inPreview = isPreviewContext(container)
    const tooltipParent = inPreview ? d3.select(container) : d3.select('body')
    const positionType = inPreview ? 'absolute' : 'fixed'

    const tooltip = tooltipParent
        .append('div')
        .attr('class', 'bar-chart-tooltip')
        .style('position', positionType)
        .style('background', 'rgba(0, 0, 0, 0.8)')
        .style('color', 'white')
        .style('padding', '8px 12px')
        .style('border-radius', '4px')
        .style('font-size', '12px')
        .style('pointer-events', 'none')
        .style('opacity', 0)
        .style('z-index', inPreview ? '1000' : '10000')

    const category = g
        .selectAll('.bar-group')
        .data(labels)
        .enter()
        .append('g')
        .attr('class', 'bar-group')
        .attr('transform', d => `translate(${x0(d)},0)`)

    datasets.forEach((ds, idx) => {
        const color = defaultConfig.colors[idx % defaultConfig.colors.length]

        category
            .selectAll(`.bar-${idx}`)
            .data((_, labelIndex) => [ds.data[labelIndex]])
            .enter()
            .append('rect')
            .attr('class', `bar-${idx}`)
            .attr('x', () => x1(ds.label))
            // Handle negative values: bars go down from 0, positive bars go up from 0
            .attr('y', d => d >= 0 ? yScale(d) : yScale(0))
            .attr('width', x1.bandwidth())
            .attr('height', d => Math.abs(yScale(d) - yScale(0)))
            .attr('fill', color)
            .style('cursor', 'pointer')
            .on('mouseover', function(event, d) {
                const groupLabel = this.parentNode.__data__
                d3.select(this).attr('opacity', 0.8)

                if (inPreview) {
                    // For preview: use clientX/Y relative to container
                    const containerRect = container.getBoundingClientRect()
                    tooltip
                        .style('opacity', 1)
                        .style('left', (event.clientX - containerRect.left + 10) + 'px')
                        .style('top', (event.clientY - containerRect.top - 10) + 'px')
                        .html(
                            `<strong>${ds.label}</strong><br>${groupLabel}: ${d.toLocaleString('id-ID')}`,
                        )
                } else {
                    // For full page: use pageX/Y
                    tooltip
                        .style('opacity', 1)
                        .style('left', (event.pageX + 10) + 'px')
                        .style('top', (event.pageY - 10) + 'px')
                        .html(
                            `<strong>${ds.label}</strong><br>${groupLabel}: ${d.toLocaleString('id-ID')}`,
                        )
                }
            })
            .on('mouseout', function() {
                d3.select(this).attr('opacity', 1)
                tooltip.style('opacity', 0)
            })
    })

    // Cleanup tooltip when chart is destroyed
    svg.on('remove', () => {
        tooltip.remove()
    })

    // legend with wrapping support for many items
    if (defaultConfig.showLegend && datasets.length > 1) {
        const legend = svg
            .append('g')
            .attr(
                'transform',
                `translate(${margin.left}, ${height + margin.top + margin.bottom + 10})`,
            )

        const itemWidth = 200 // Increased from 150 to prevent overlap
        const itemHeight = 22 // Increased from 20 for better spacing
        const itemsPerRow = Math.max(1, Math.floor(displayWidth / itemWidth))
        const maxLabelLength = 22 // Maximum characters before truncating

        datasets.forEach((ds, i) => {
            const color = defaultConfig.colors[i % defaultConfig.colors.length]
            const row = Math.floor(i / itemsPerRow)
            const col = i % itemsPerRow
            const xPos = col * itemWidth
            const yPos = row * itemHeight

            const lg = legend.append('g').attr('transform', `translate(${xPos},${yPos})`)

            lg.append('rect').attr('width', 14).attr('height', 14).attr('fill', color)

            // Truncate long labels to prevent overlap
            const labelText = ds.label.length > maxLabelLength
                ? ds.label.substring(0, maxLabelLength) + '...'
                : ds.label

            lg.append('text')
                .attr('x', 20)
                .attr('y', 11)
                .style('font-size', '11px')
                .style('fill', '#666')
                .text(labelText)
                .append('title') // Add tooltip for full text
                .text(ds.label)
        })
    }
}

/**
 * PIE / DONUT CHART – tooltip + legend
 */
function createPieChart(container, data, config = {}) {
    if (!container || !data || !data.labels) return

    const chartConfig = getChartConfig()
    const defaultConfig = {
        colors: config.colors || chartConfig.COLORS.CHART_COLORS,
        showLegend: config.showLegend !== undefined ? config.showLegend : true,
        showPercentage: config.showPercentage !== undefined ? config.showPercentage : true,
        showLabels: config.showLabels !== undefined ? config.showLabels : true,
        innerRadius: config.innerRadius || 0,
        height: config.height || chartConfig.DIMENSIONS.HEIGHT,
    }

    container.innerHTML = ''

    const labels = data.labels
    const values =
        data.datasets && data.datasets[0] ?
        data.datasets[0].data.map(v => (typeof v === 'number' ? v : Number(v))) :
        (data.values || []).map(v => (typeof v === 'number' ? v : Number(v)))

    if (!values.length) {
        container.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:center;height:400px;color:#999;">Tidak ada data untuk ditampilkan</div>'
        return
    }

    const containerWidth = container.clientWidth || chartConfig.DIMENSIONS.WIDTH
    const width = containerWidth
    const height = defaultConfig.height
    const radius = Math.min(width, height) / 2 - 30

    const svg = d3
        .select(container)
        .append('svg')
        .attr('width', width)
        .attr('height', height)

    const g = svg
        .append('g')
        .attr('transform', `translate(${width / 2},${height / 2})`)

    const pie = d3
        .pie()
        .sort(null)
        .value(d => d.value)

    const dataReady = pie(labels.map((label, i) => ({ label, value: values[i] })))

    const arc = d3.arc().innerRadius(defaultConfig.innerRadius).outerRadius(radius)
    const arcHover = d3.arc().innerRadius(defaultConfig.innerRadius).outerRadius(radius + 8)

    const colorScale = d3
        .scaleOrdinal()
        .domain(labels)
        .range(defaultConfig.colors)

    const tooltip = d3
        .select(container)
        .append('div')
        .style('position', 'absolute')
        .style('background', 'rgba(0, 0, 0, 0.8)')
        .style('color', 'white')
        .style('padding', '8px 12px')
        .style('border-radius', '4px')
        .style('font-size', '12px')
        .style('pointer-events', 'none')
        .style('opacity', 0)
        .style('z-index', 1000)

    const total = d3.sum(values)

    g
        .selectAll('path')
        .data(dataReady)
        .enter()
        .append('path')
        .attr('d', arc)
        .attr('fill', d => colorScale(d.data.label))
        .style('cursor', 'pointer')
        .on('mouseover', function(event, d) {
                d3.select(this).transition().duration(150).attr('d', arcHover(d))
                const [x, y] = d3.pointer(event, container)
                const pct = (d.data.value / total) * 100
                tooltip
                    .style('opacity', 1)
                    .style('left', x + 10 + 'px')
                    .style('top', y - 10 + 'px')
                    .html(
                        `<strong>${d.data.label}</strong><br>${d.data.value.toLocaleString(
            'id-ID',
          )}${defaultConfig.showPercentage ? `<br>${pct.toFixed(1)}%` : ''}`,
        )
    })
    .on('mouseout', function () {
      d3.select(this).transition().duration(150).attr('d', arc)
      tooltip.style('opacity', 0)
    })

  // Leader lines with labels for download mode (similar to choropleth)
  const showLeaderLines = config.showLeaderLines || false
  
  if (showLeaderLines) {
    const labelGroup = g.append('g').attr('class', 'pie-labels')
    const lineGroup = g.append('g').attr('class', 'pie-leader-lines')
    
    // Calculate label positions outside the pie (lebih dekat)
    const outerRadius = radius + 5
    const labelArc = d3.arc().innerRadius(outerRadius).outerRadius(outerRadius)
    
    dataReady.forEach((d) => {
      // Get centroid of the slice (starting point)
      const [cx, cy] = arc.centroid(d)
      
      // Get label position (ending point)
      const [lx, ly] = labelArc.centroid(d)
      
      // Determine text anchor based on which side of pie
      const midAngle = (d.startAngle + d.endAngle) / 2
      const textAnchor = midAngle < Math.PI ? 'start' : 'end'
      
      // Create label
      const label = labelGroup.append('g')
        .attr('transform', `translate(${lx},${ly})`)
      
      const padding = 4
      const pct = (d.data.value / total) * 100
      
      const text = label.append('text')
        .attr('text-anchor', textAnchor)
        .attr('dy', '0.35em')
        .style('font-size', '10px')
        .style('font-weight', '600')
        .style('fill', '#1f2937')
        .style('pointer-events', 'none')
      
      // Add label name
      text.append('tspan')
        .attr('x', 0)
        .attr('dy', 0)
        .style('font-size', '9px')
        .text(d.data.label)
      
      // Add value and percentage below
      text.append('tspan')
        .attr('x', 0)
        .attr('dy', '1.2em')
        .style('font-size', '10px')
        .style('font-weight', 'bold')
        .text(`${d.data.value.toLocaleString('id-ID')} (${pct.toFixed(1)}%)`)
      
      // Get text bounding box
      const bbox = text.node().getBBox()
      
      // Insert background rectangle
      label.insert('rect', 'text')
        .attr('x', bbox.x - padding)
        .attr('y', bbox.y - padding)
        .attr('width', bbox.width + padding * 2)
        .attr('height', bbox.height + padding * 2)
        .attr('rx', 3)
        .style('fill', 'rgba(255, 255, 255, 0.95)')
        .style('stroke', colorScale(d.data.label))
        .style('stroke-width', 1.5)
        .style('pointer-events', 'none')
      
      // Calculate line endpoint at box edge
      let boxEdgeX, boxEdgeY
      if (textAnchor === 'start') {
        // Label on RIGHT side - line from left edge of box
        boxEdgeX = lx + bbox.x - padding
        boxEdgeY = ly + bbox.y + bbox.height / 2
      } else {
        // Label on LEFT side - line from right edge of box
        boxEdgeX = lx + bbox.x + bbox.width + padding
        boxEdgeY = ly + bbox.y + bbox.height / 2
      }
      
      // Draw leader line from slice centroid to label box
      lineGroup.insert('line', 'circle')
        .attr('x1', cx)
        .attr('y1', cy)
        .attr('x2', boxEdgeX)
        .attr('y2', boxEdgeY)
        .attr('stroke', colorScale(d.data.label))
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '3,2')
        .attr('opacity', 0.8)
    })
  } else if (defaultConfig.showLabels) {
    // Original inline labels (only if not using leader lines)
    const labelArc = d3.arc().innerRadius(radius + 10).outerRadius(radius + 10)

    g
      .selectAll('text')
      .data(dataReady)
      .enter()
      .append('text')
      .attr('transform', d => `translate(${labelArc.centroid(d)})`)
      .attr('dy', '0.35em')
      .style('font-size', '11px')
      .style('text-anchor', 'middle')
      .text(d => d.data.label)
  }

  // legend with multi-column support for many items
  if (defaultConfig.showLegend) {
    const legend = svg.append('g').attr('transform', `translate(20, 20)`)

    const itemHeight = 20 // Increased from 18 for better spacing
    const maxItemsPerColumn = Math.max(8, Math.ceil(height / 40)) // Limit items per column
    const columnWidth = 180 // Increased from 160 to prevent overlap
    const maxLabelLength = 20 // Maximum characters before truncating

    dataReady.forEach((d, i) => {
      const col = Math.floor(i / maxItemsPerColumn)
      const row = i % maxItemsPerColumn
      const xPos = col * columnWidth
      const yPos = row * itemHeight

      const lg = legend.append('g').attr('transform', `translate(${xPos}, ${yPos})`)
      lg.append('rect').attr('width', 14).attr('height', 14).attr('fill', colorScale(d.data.label))

      // Truncate long labels to prevent overlap
      const labelText = d.data.label.length > maxLabelLength
        ? d.data.label.substring(0, maxLabelLength) + '...'
        : d.data.label

      lg.append('text')
        .attr('x', 20)
        .attr('y', 11)
        .style('font-size', '11px')
        .style('fill', '#666')
        .text(labelText)
        .append('title') // Add tooltip for full text
        .text(d.data.label)
    })
  }
}

/**
 * MINI CHART – preview (line / bar) + tooltip kecil
 */
function createMiniChart(container, data, config = {}) {
  if (!container || !data || !data.labels) return

  const chartConfig = getChartConfig()

  // jenis chart dari Beranda (viz.chart_type)
  const chartType =
    typeof config === 'string'
      ? config
      : config.chartType || config.type || 'line'

  container.innerHTML = ''

  const margin = { top: 10, right: 12, bottom: 32, left: 44 }
  // Pastikan width/height tidak nol supaya mini preview tidak keperas
  const containerWidth = Math.max(container.clientWidth || 0, chartConfig.DIMENSIONS.WIDTH / 3)
  const containerHeight = Math.max(container.clientHeight || 0, config.height || 210)

  const width = containerWidth - margin.left - margin.right
  const height = containerHeight - margin.top - margin.bottom

  const svg = d3
    .select(container)
    .append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)

  const g = svg
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  const labels = data.labels || []

  // ➜ kalau backend kirim datasets, pakai semuanya
  const rawDatasets =
    data.datasets && data.datasets.length > 0
      ? data.datasets
      : [{ label: 'Data', data: data.values || [] }]

  const datasets = rawDatasets.map(ds => ({
    ...ds,
    data: ds.data.map(v => (typeof v === 'number' ? v : Number(v))),
  }))

  const allValues = datasets
    .flatMap(ds => ds.data)
    .filter(v => !Number.isNaN(v))

  if (!allValues.length) return

  // Handle negative values - include 0 in domain
  const rawMin = d3.min(allValues)
  const rawMax = d3.max(allValues)
  const domainMin = Math.min(0, rawMin)
  const domainMax = Math.max(0, rawMax)

  // If all values are positive, keep yMin at 0 (no padding below zero)
  const yMin = rawMin >= 0 ? 0 : domainMin
  const hasNegativeValues = rawMin < 0

  const yScale = d3
    .scaleLinear()
    .domain([yMin, domainMax])
    .nice()
    .range([height, 0])

  const colors = config.colors || chartConfig.COLORS.CHART_COLORS

  // tooltip kecil
  const tooltip = d3
    .select(container)
    .append('div')
    .style('position', 'absolute')
    .style('background', 'rgba(0,0,0,0.8)')
    .style('color', '#fff')
    .style('padding', '4px 8px')
    .style('border-radius', '4px')
    .style('font-size', '10px')
    .style('pointer-events', 'none')
    .style('opacity', 0)

  // Y-axis grid lines
  const yAxisGrid = d3
    .axisLeft(yScale)
    .tickSize(-width)
    .tickFormat('')
    .ticks(5)

  g.append('g')
    .attr('class', 'grid')
    .call(yAxisGrid)
    .selectAll('line')
    .style('stroke', '#e0e0e0')
    .style('stroke-dasharray', '2,2')
    .style('opacity', 0.7)

  g.select('.grid').select('.domain').remove()

  // Y-axis formatter: gunakan fixed untuk kisaran kecil supaya tidak jadi "500m"
  const absMax = Math.max(Math.abs(domainMin), Math.abs(domainMax))
  const yTickFormat =
    absMax < 1000
      ? d3.format('.2f')
      : d3.format('.2s')

  const yAxis = d3.axisLeft(yScale).ticks(5).tickFormat(yTickFormat)

  g.append('g')
    .attr('class', 'y-axis')
    .call(yAxis)
    .selectAll('text')
    .style('font-size', '9px')
    .style('fill', '#666')

  g.select('.y-axis').select('.domain').style('stroke', '#999')
  g.selectAll('.y-axis .tick line').style('stroke', '#999')

  if (chartType === 'bar') {
    // ===== MINI GROUPED BAR =====
    const x0 = d3.scaleBand().domain(labels).range([0, width]).padding(0.15)
    const x1 = d3
      .scaleBand()
      .domain(datasets.map(d => d.label))
      .range([0, x0.bandwidth()])
      .padding(0.05)

    const group = g
      .selectAll('.mini-bar-group')
      .data(labels)
      .enter()
      .append('g')
      .attr('class', 'mini-bar-group')
      .attr('transform', d => `translate(${x0(d)},0)`)

    datasets.forEach((ds, idx) => {
      const color = colors[idx % colors.length]

      group
        .selectAll(`.mini-bar-${idx}`)
        .data((_, i) => [ds.data[i]])
        .enter()
        .append('rect')
        .attr('class', `mini-bar-${idx}`)
        .attr('x', () => x1(ds.label))
        // Handle negative values: bars go down from 0, positive bars go up from 0
        .attr('y', d => d >= 0 ? yScale(d) : yScale(0))
        .attr('width', x1.bandwidth())
        .attr('height', d => Math.abs(yScale(d) - yScale(0)))
        .attr('fill', color)
        .on('mouseover', function (event, d) {
          const label = this.parentNode.__data__
          const [x, y] = d3.pointer(event, container)
          const seriesLabel = datasets.length > 1 ? `${ds.label} - ` : ''
          tooltip
            .style('opacity', 1)
            .style('left', x + 8 + 'px')
            .style('top', y - 8 + 'px')
            .text(`${seriesLabel}${label}: ${d.toLocaleString('id-ID')}`)
        })
        .on('mouseout', () => tooltip.style('opacity', 0))
    })

    // X-axis for bar chart - position at bottom if there are negative values
    const xAxis = d3.axisBottom(x0).tickFormat(d => {
      // Truncate long labels
      return d.length > 8 ? d.substring(0, 8) + '...' : d
    })

    const xAxisPosition = hasNegativeValues ? height : yScale(0)
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${xAxisPosition})`)
      .call(xAxis)
      .selectAll('text')
      .style('font-size', '9px')
      .style('fill', '#666')
      .attr('transform', 'rotate(-15)')
      .style('text-anchor', 'end')

    g.select('.x-axis').select('.domain').style('stroke', '#999')
    g.selectAll('.x-axis .tick line').style('stroke', '#999')

    // Add zero line if there are negative values
    if (hasNegativeValues) {
      g.append('line')
        .attr('x1', 0)
        .attr('x2', width)
        .attr('y1', yScale(0))
        .attr('y2', yScale(0))
        .style('stroke', '#999')
        .style('stroke-width', 0.5)
        .style('stroke-dasharray', '2,2')
    }
  } else {
    // ===== MINI MULTI LINE =====
    const xScale = d3
      .scaleLinear()
      .domain([0, labels.length - 1])
      .range([0, width])

    const line = d3
      .line()
      .x((d, i) => xScale(i))
      .y(d => yScale(d))
      .curve(d3.curveMonotoneX)

    datasets.forEach((ds, idx) => {
      const color = colors[idx % colors.length]

      g.append('path')
        .datum(ds.data)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 1.3)
        .attr('d', line)

      g.selectAll(`.mini-dot-${idx}`)
        .data(ds.data)
        .enter()
        .append('circle')
        .attr('class', `mini-dot-${idx}`)
        .attr('cx', (d, i) => xScale(i))
        .attr('cy', d => yScale(d))
        .attr('r', 2.3)
        .attr('fill', color)
        .on('mouseover', function (event, d) {
          const i = ds.data.indexOf(d)
          const [x, y] = d3.pointer(event, container)
          const seriesLabel = datasets.length > 1 ? `${ds.label} - ` : ''
          tooltip
            .style('opacity', 1)
            .style('left', x + 8 + 'px')
            .style('top', y - 8 + 'px')
            .text(`${seriesLabel}${labels[i]}: ${d.toLocaleString('id-ID')}`)
        })
        .on('mouseout', () => tooltip.style('opacity', 0))
    })

    // X-axis for line chart
    const xAxisScale = d3
      .scaleBand()
      .domain(labels)
      .range([0, width])

    const xAxis = d3.axisBottom(xAxisScale).tickFormat(d => {
      // Truncate long labels
      return d.length > 8 ? d.substring(0, 8) + '...' : d
    })

    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${height})`)
      .call(xAxis)
      .selectAll('text')
      .style('font-size', '9px')
      .style('fill', '#666')
      .attr('transform', 'rotate(-15)')
      .style('text-anchor', 'end')

    g.select('.x-axis').select('.domain').style('stroke', '#999')
    g.selectAll('.x-axis .tick line').style('stroke', '#999')
  }
}


/**
 * CHOROPLETH MAP – simple SVG map for NTT
 */
async function createChoroplethMap(container, data, config = {}) {
    if (!container || !data) return

    // Selalu bersihkan container terlebih dahulu agar tidak terjadi duplikasi
    container.innerHTML = ''
    container.style.position = 'relative'

    // Abort/cancel handling to avoid double render when effect reruns quickly
    let cancelled = false
    const abortSignal = config.abortSignal
    if (abortSignal) {
        if (abortSignal.aborted) {
            return // sudah dibatalkan, container sudah dibersihkan di atas
        }
        abortSignal.addEventListener('abort', () => {
            cancelled = true
        }, { once: true })
    }

    const geoPath = data.geojson_path || config.geojsonPath || '/geo/ntt-kabkota.geojson'
    const valueKey = data.value_key || config.valueKey || 'value'
    // Pisahkan key yang dipakai di dataset vs GeoJSON supaya bisa join nama dimensi -> nama GeoJSON
    const dataKey = data.data_key || data.kode_key || config.dataKey || config.kodeKey || 'join_name'
    const kodeKey = data.kode_key || config.kodeKey || dataKey
    const geoKey = data.geo_key || config.geoKey || dataKey || 'name'
    const nameKey = data.name_key || config.nameKey || 'join_name'

    const normalizeRegionKey = (value) => {
        if (value === undefined || value === null) return ''

        let normalized = value
            .toString()
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ' ')
            
        normalized = normalized
            .replace(/^kabupaten\s+/i, '')
            .replace(/^kab\.\s*/i, '')
            .replace(/^kab\s+/i, '')

        return normalized.trim()
    }

    const regionData = data.features || []

    const valueMap = new Map()
    const nameMap = new Map()
    regionData.forEach(f => {
        // Ambil kandidat key dari berbagai sumber supaya toleran
        const rawCandidates = [
            f[dataKey],
            f[kodeKey],
            f.kode_wilayah,
            f.code,
            f[nameKey],
            f.nama_wilayah,
            f.properties?.[dataKey],
            f.properties?.[kodeKey],
            f.properties?.kode_wilayah,
            f.properties?.code,
            f.properties?.[nameKey],
            f.properties?.nama_wilayah,
        ].filter(Boolean)

        const rawCode = rawCandidates[0] ?? ''
        const code = normalizeRegionKey(rawCode)

        const numericValue = Number(f[valueKey] ?? f.properties?.[valueKey])
        if (code && Number.isFinite(numericValue)) {
            valueMap.set(code, numericValue)

            const displayName =
                f[nameKey] ??
                f.nama_wilayah ??
                f.name ??
                f.properties?.[nameKey] ??
                f.properties?.name ??
                rawCode

            nameMap.set(code, displayName)
        }
    })

    if (!valueMap.size) {
        container.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:center;height:420px;color:#999;">Data peta tidak memiliki kode wilayah yang cocok dengan GeoJSON.</div>'
        return
    }

    const values = Array.from(valueMap.values())

    let geojson
    try {
        geojson = await d3.json(geoPath, abortSignal ? { signal: abortSignal } : undefined)
        if (cancelled) return
    } catch (err) {
        if (err?.name === 'AbortError' || cancelled) {
            // Abort karena unmount/rerender cepat — cukup keluar tanpa log/error
            return
        }
        console.error('Gagal memuat GeoJSON:', err)
        container.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:center;height:420px;color:#b91c1c;">GeoJSON peta tidak dapat dimuat. Periksa jalur berkas.</div>'
        return
    }

    const width = container.clientWidth || 800
    // responsif: tinggi/margin lebih kecil di layar sempit supaya peta tidak terpotong
    const isNarrow = (container.clientWidth || window.innerWidth) < 640
    const height = config.height || (isNarrow ? 360 : 620)
    const margin = config.margin || (isNarrow
        ? { top: 10, right: 10, bottom: 50, left: 10 }
        : { top: 16, right: 16, bottom: 80, left: 16 })

    const innerWidth = width - margin.left - margin.right
    const innerHeight = height - margin.top - margin.bottom

    const svg = d3
        .select(container)
        .append('svg')
        .attr('width', width)
        .attr('height', height)
    if (cancelled) {
        svg.remove()
        return
    }

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`)

    const projection = d3.geoMercator().fitSize([innerWidth, innerHeight], geojson)
    const path = d3.geoPath().projection(projection)

    const minVal = d3.min(values)
    const maxVal = d3.max(values)
    const colorStops = config.colorRange || ['#e0f2fe', '#003D7A']
    const colorInterpolator =
        config.colorInterpolator ||
        (colorStops.length >= 2 ? d3.interpolateRgbBasis(colorStops) : d3.interpolateBlues)

    const colorScale =
        minVal === maxVal
            ? () => '#4FC3F7'
            : d3.scaleSequential().domain([minVal, maxVal]).interpolator(colorInterpolator)

    const tooltip = d3
        .select(container)
        .append('div')
        .attr('class', 'choropleth-tooltip')
        .style('position', 'absolute')
        .style('pointer-events', 'none')
        .style('background', '#0f172a')
        .style('color', '#f8fafc')
        .style('padding', '8px 10px')
        .style('border-radius', '8px')
        .style('font-size', '12px')
        .style('opacity', 0)
        .style('box-shadow', '0 4px 12px rgba(0,0,0,0.15)')

    g.selectAll('path')
        .data(geojson.features)
        .join('path')
        .attr('d', path)
        .attr('fill', d => {
            const code = normalizeRegionKey(
                d.properties?.[geoKey] ??
                d.properties?.[kodeKey] ??
                d.properties?.kode_wilayah ??
                d.properties?.code ??
                ''
            )
            const val = valueMap.get(code)
            return Number.isFinite(val) ? colorScale(val) : '#e5e7eb'
        })
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 0.8)
        .attr('fill-opacity', 0.9)
        .on('mousemove', (event, d) => {
            const code = normalizeRegionKey(
                d.properties?.[geoKey] ??
                d.properties?.[kodeKey] ??
                d.properties?.kode_wilayah ??
                d.properties?.code ??
                ''
            )
            const val = valueMap.get(code)
            const nama =
                nameMap.get(code) ||
                d.properties?.[nameKey] ||
                d.properties?.nama_wilayah ||
                d.properties?.name ||
                d.properties?.NAME_2 ||
                code

            tooltip
                .style('opacity', 0.95)
                .style('left', `${event.offsetX + 12}px`)
                .style('top', `${event.offsetY - 10}px`)
                .html(
                    `<div style="font-weight:600;margin-bottom:4px;">${nama}</div>` +
                        `<div style="color:#c7d2fe;">Nilai: ${
                            Number.isFinite(val) ? val.toFixed(2) : 'Tidak ada'
                        }</div>`
                )

            d3.select(event.currentTarget)
                .attr('stroke', '#0ea5e9')
                .attr('stroke-width', 1.6)
        })
        .on('mouseleave', (event) => {
            tooltip.style('opacity', 0)
            d3.select(event.currentTarget)
                .attr('stroke', '#ffffff')
                .attr('stroke-width', 0.8)
        })

    // Add permanent labels with leader lines for download mode
    const showLabels = config.showLabels || false
    if (showLabels) {
        const labelGroup = g.append('g').attr('class', 'choropleth-labels')
        const lineGroup = g.append('g').attr('class', 'choropleth-leader-lines')

        // Collect all features with positions
        const featureData = []
        geojson.features.forEach(feature => {
            const code = normalizeRegionKey(
                feature.properties?.[geoKey] ??
                feature.properties?.[kodeKey] ??
                feature.properties?.kode_wilayah ??
                feature.properties?.code ??
                ''
            )
            const val = valueMap.get(code)
            const nama =
                nameMap.get(code) ||
                feature.properties?.[nameKey] ||
                feature.properties?.nama_wilayah ||
                feature.properties?.name ||
                feature.properties?.NAME_2 ||
                code

            if (!Number.isFinite(val)) return

            const centroid = path.centroid(feature)
            const [cx, cy] = centroid

            if (!isFinite(cx) || !isFinite(cy)) return

            featureData.push({ feature, code, val, nama, cx, cy })
        })

        // Manual positioning per region for better control
        featureData.forEach((item) => {
            let { val, nama, cx, cy } = item
            const lineColor = '#749bdaff' // Single color for all lines
            
            // Store original centroid for direction calculation
            const originalCx = cx
            const originalCy = cy
            
            // Manual centroid adjustment for regions with centroid in ocean
            const namaLower = nama.toLowerCase().replace(/^(kabupaten|kab\.|kota)\s+/i, '').trim()
            if (namaLower.includes('flores timur')) {
                // Move centroid to land (adjust coordinates)
                cx = cx - 15
                cy = cy - 5
            } else if (namaLower.includes('sikka')) {
                // Move centroid to land (adjust coordinates)
                cx = cx - 20
                cy = cy + 8
            }
            
            let labelX, labelY, textAnchor
            const offset = 35 // Base offset distance
            
            // Manual positioning for each region
            // Format: [offsetX, offsetY, textAnchor]
            // textAnchor: 'start' (left-aligned), 'end' (right-aligned), 'middle' (centered)
            
            if (namaLower.includes('kupang') && namaLower.includes('kota')) {
                // Kota Kupang - bottom right
                labelX = cx + 40
                labelY = cy + 45
                textAnchor = 'start'
            } else if (namaLower.includes('kupang')) {
                // Kabupaten Kupang - left
                labelX = cx - 45
                labelY = cy
                textAnchor = 'end'
            } else if (namaLower.includes('timor tengah selatan') || namaLower.includes('tts')) {
                // TTS - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('timor tengah utara') || namaLower.includes('ttu')) {
                // TTU - left
                labelX = cx - 45
                labelY = cy
                textAnchor = 'end'      
            } else if (namaLower.includes('belu')) {
                // Belu - top
                labelX = cx
                labelY = cy - 45
                textAnchor = 'middle'
            } else if (namaLower.includes('alor')) {
                // Alor - top right
                labelX = cx + 35
                labelY = cy - 45
                textAnchor = 'start'
            } else if (namaLower.includes('lembata')) {
                // Lembata - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('flores timur')) {
                // Flores Timur - top
                labelX = cx
                labelY = cy - 45
                textAnchor = 'middle'
            } else if (namaLower.includes('sikka')) {
                // Sikka - top
                labelX = cx
                labelY = cy - 45
                textAnchor = 'middle'
            } else if (namaLower.includes('ende')) {
                // Ende - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('nagekeo')) {
                // Nagekeo - top 
                labelX = cx 
                labelY = cy - 45
                textAnchor = 'middle'
            } else if (namaLower.includes('ngada')) {
                // Ngada - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('manggarai timur')) {
                // Manggarai Timur - top
                labelX = cx
                labelY = cy - 55
                textAnchor = 'middle'
            } else if (namaLower.includes('manggarai barat')) {
                // Manggarai Barat - top left
                labelX = cx - 35
                labelY = cy - 45
                textAnchor = 'end'
            } else if (namaLower.includes('manggarai')) {
                // Manggarai - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('sumba barat daya')) {
                // Sumba Barat Daya - top
                labelX = cx
                labelY = cy - 45
                textAnchor = 'middle'
            } else if (namaLower.includes('sumba tengah')) {
                // Sumba Tengah - top
                labelX = cx + 70
                labelY = cy - 45
                textAnchor = 'middle'
            } else if (namaLower.includes('sumba barat')) {
                // Sumba Barat - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('sumba timur')) {
                // Sumba Timur - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('rote ndao')) {
                // Rote Ndao - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('sabu raijua')) {
                // Sabu Raijua - bottom
                labelX = cx
                labelY = cy + 45
                textAnchor = 'middle'
            } else if (namaLower.includes('malaka')) {
                // Malaka - right bottom
                labelX = cx 
                labelY = cy + 45
                textAnchor = 'middle'
            } else {
                // Default positioning for any unmatched region
                labelX = cx + offset
                labelY = cy
                textAnchor = 'start'
            }
            
            // Keep labels within bounds
            labelX = Math.max(55, Math.min(innerWidth - 55, labelX))
            labelY = Math.max(20, Math.min(innerHeight - 20, labelY))
            
            drawLabelWithLine(lineGroup, labelGroup, cx, cy, labelX, labelY, nama, val, lineColor, textAnchor, originalCy)
        })

        // Helper function to draw label with leader line
        function drawLabelWithLine(lineGroup, labelGroup, cx, cy, labelX, labelY, nama, val, lineColor, textAnchor, originalCy) {
            // Draw small dot at centroid
            lineGroup.append('circle')
                .attr('cx', cx)
                .attr('cy', cy)
                .attr('r', 2.5)
                .attr('fill', lineColor)
                .attr('stroke', '#ffffff')
                .attr('stroke-width', 1)

            // Create label
            const label = labelGroup.append('g')
                .attr('transform', `translate(${labelX},${labelY})`)

            const padding = 4
            const text = label.append('text')
                .attr('text-anchor', textAnchor)
                .attr('dy', '0.35em')
                .style('font-size', '9.5px')
                .style('font-weight', '600')
                .style('fill', '#1f2937')
                .style('pointer-events', 'none')

            // Add region name
            text.append('tspan')
                .attr('x', 0)
                .attr('dy', 0)
                .style('font-size', '8.5px')
                .text(nama)

            // Add value below name
            text.append('tspan')
                .attr('x', 0)
                .attr('dy', '1.2em')
                .style('font-size', '9.5px')
                .style('font-weight', 'bold')
                .text(val.toFixed(2))

            // Get text bounding box
            const bbox = text.node().getBBox()

            // Insert background rectangle
            label.insert('rect', 'text')
                .attr('x', bbox.x - padding)
                .attr('y', bbox.y - padding)
                .attr('width', bbox.width + padding * 2)
                .attr('height', bbox.height + padding * 2)
                .attr('rx', 3)
                .style('fill', 'rgba(255, 255, 255, 0.95)')
                .style('stroke', lineColor)
                .style('stroke-width', 1.5)
                .style('pointer-events', 'none')

            // Calculate line endpoint at box edge (based on tooltip direction)
            let boxEdgeX, boxEdgeY
            if (textAnchor === 'start') {
                // Tooltip di KANAN wilayah - garis dari kiri box
                boxEdgeX = labelX + bbox.x - padding
                boxEdgeY = labelY + bbox.y + bbox.height / 2
            } else if (textAnchor === 'end') {
                // Tooltip di KIRI wilayah - garis dari kanan box
                boxEdgeX = labelX + bbox.x + bbox.width + padding
                boxEdgeY = labelY + bbox.y + bbox.height / 2
            } else { // middle (atas atau bawah)
                // Determine if tooltip is above or below centroid using ORIGINAL centroid
                boxEdgeX = labelX
                if (labelY < originalCy) {
                    // Tooltip di ATAS wilayah - garis dari bawah box
                    boxEdgeY = labelY + bbox.y + bbox.height + padding
                } else {
                    // Tooltip di BAWAH wilayah - garis dari atas box
                    boxEdgeY = labelY + bbox.y - padding
                }
            }

            // Draw leader line from centroid to box edge
            lineGroup.insert('line', 'circle')
                .attr('x1', cx)
                .attr('y1', cy)
                .attr('x2', boxEdgeX)
                .attr('y2', boxEdgeY)
                .attr('stroke', lineColor)
                .attr('stroke-width', 2)
                .attr('stroke-dasharray', '4,2')
                .attr('opacity', 0.9)
        }
    }

    // Legend
    const legendWidth = Math.min(240, innerWidth)
    const legendHeight = 12
    const legendSteps = 6
    const legendX = margin.left
    const legendY = height - margin.bottom + 20

    const legendScale =
        minVal === maxVal
            ? null
            : d3
                .scaleLinear()
                .domain([minVal, maxVal])
                .range([0, legendWidth])

    const legend = svg.append('g').attr('transform', `translate(${legendX},${legendY})`)

    if (legendScale) {
        const legendData = d3.range(legendSteps).map(i => minVal + ((maxVal - minVal) / (legendSteps - 1)) * i)

        legend
            .selectAll('rect')
            .data(legendData)
            .join('rect')
            .attr('x', d => legendScale(d))
            .attr('y', 0)
            .attr('width', legendWidth / legendSteps + 1)
            .attr('height', legendHeight)
            .attr('fill', d => colorScale(d))

        const legendAxis = d3.axisBottom(legendScale).ticks(legendSteps - 1).tickFormat(d => d3.format('.2s')(d))

        legend
            .append('g')
            .attr('transform', `translate(0, ${legendHeight})`)
            .call(legendAxis)
            .selectAll('text')
            .style('font-size', '11px')
            .style('fill', '#475569')

        legend
            .append('text')
            .attr('x', 0)
            .attr('y', -6)
            .style('font-size', '12px')
            .style('fill', '#1f2937')
            .style('font-weight', '600')
            .text(config.legendTitle || 'Skala nilai')
    } else {
        legend
            .append('rect')
            .attr('width', legendWidth / 2)
            .attr('height', legendHeight)
            .attr('fill', '#4FC3F7')
            .attr('rx', 4)

        legend
            .append('text')
            .attr('x', legendWidth / 2 + 8)
            .attr('y', legendHeight - 2)
            .style('font-size', '12px')
            .style('fill', '#1f2937')
            .text('Semua wilayah memiliki nilai yang sama')
    }
}


export { createLineChart, createBarChart, createPieChart, createMiniChart, createChoroplethMap }

export default {
  createLineChart,
  createBarChart,
  createPieChart,
  createMiniChart,
  createChoroplethMap,
}
