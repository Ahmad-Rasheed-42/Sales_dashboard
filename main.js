import * as d3 from 'd3';

// State
let rawData = [];
let filteredData = [];
let encodeBy = 'Quantity'; // or 'Discount'
let sortAscending = false;
let abstractVisible = false;

// Formatters
const fMoney = d3.format("$,.2f");
const fNum = d3.format(",.0f");

// DOM Elements
const tooltip = d3.select("#tooltip");

// Margins
const margin = { top: 20, right: 30, bottom: 50, left: 60 };

// Init function
async function init() {
  try {
    const data = await d3.csv('./Global_Superstore2.csv');
    
    // Parse numeric fields and dates
    const parseDate = d3.timeParse("%d-%m-%Y"); // typical for superstore, or auto parse
    const parseDate2 = d3.timeParse("%m/%d/%Y");
    const parseDate3 = d3.timeParse("%Y-%m-%d");
    
    // Take a sample or all. Let's take the first 5000 rows to ensure performance and meet "at least 1000 rows" rule.
    rawData = data.slice(0, 5000).map(d => {
      let date = parseDate(d['Order Date']) || parseDate2(d['Order Date']) || parseDate3(d['Order Date']) || new Date(d['Order Date']);
      return {
        ...d,
        Sales: +d.Sales || 0,
        Profit: +d.Profit || 0,
        Quantity: +d.Quantity || 0,
        Discount: +d.Discount || 0,
        Year: date ? date.getFullYear().toString() : "Unknown",
        Category: d.Category || "Unknown",
        SubCategory: d['Sub-Category'] || "Unknown"
      };
    }).filter(d => d.Year !== "Unknown" && !isNaN(d.Sales));

    filteredData = [...rawData];

    setupControls();
    updateCharts();
    updateKPIs();
  } catch (error) {
    console.error("Error loading CSV:", error);
  }
}

function setupControls() {
  const years = ["All", ...Array.from(new Set(rawData.map(d => d.Year))).sort()];
  const categories = ["All", ...Array.from(new Set(rawData.map(d => d.Category))).sort()];

  const yearSelect = d3.select("#year-select");
  yearSelect.selectAll("option")
    .data(years)
    .join("option")
    .attr("value", d => d)
    .text(d => d);

  const catSelect = d3.select("#category-select");
  catSelect.selectAll("option")
    .data(categories)
    .join("option")
    .attr("value", d => d)
    .text(d => d);

  // Filter interaction
  d3.selectAll("#year-select, #category-select").on("change", () => {
    const selectedYear = d3.select("#year-select").property("value");
    const selectedCat = d3.select("#category-select").property("value");

    filteredData = rawData.filter(d => {
      const yearMatch = selectedYear === "All" || d.Year === selectedYear;
      const catMatch = selectedCat === "All" || d.Category === selectedCat;
      return yearMatch && catMatch;
    });

    updateCharts();
    updateKPIs();
  });

  // Encode interaction
  d3.selectAll('input[name="encode"]').on("change", function() {
    encodeBy = this.value;
    updateCharts();
  });

  // Reconfigure interaction (Sort)
  d3.select("#sort-btn").on("click", () => {
    sortAscending = !sortAscending;
    updateBarChart();
  });

  // Abstract interaction (Toggle KPI)
  d3.select("#abstract-btn").on("click", () => {
    abstractVisible = !abstractVisible;
    d3.select("#summary-view").classed("hidden", !abstractVisible);
  });
}

function updateKPIs() {
  const totalSales = d3.sum(filteredData, d => d.Sales);
  const totalProfit = d3.sum(filteredData, d => d.Profit);
  const totalOrders = filteredData.length;

  d3.select("#kpi-sales").text(fMoney(totalSales));
  d3.select("#kpi-profit").text(fMoney(totalProfit));
  d3.select("#kpi-orders").text(fNum(totalOrders));
}

function updateCharts() {
  updateScatterPlot();
  updateBarChart();
}

let scatterSelection = null;

function updateScatterPlot() {
  const container = d3.select("#scatter-plot").node();
  const width = container.clientWidth;
  const height = container.clientHeight;
  
  d3.select("#scatter-plot").selectAll("svg").remove();
  
  const svg = d3.select("#scatter-plot").append("svg")
    .attr("width", width)
    .attr("height", height);

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const g = svg.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  // Scales
  const xScale = d3.scaleLinear()
    .domain([0, d3.max(filteredData, d => d.Sales) || 1])
    .range([0, innerWidth])
    .nice();

  const minProfit = d3.min(filteredData, d => d.Profit) || 0;
  const maxProfit = d3.max(filteredData, d => d.Profit) || 1;
  const yScale = d3.scaleLinear()
    .domain([minProfit, maxProfit])
    .range([innerHeight, 0])
    .nice();

  const rScale = d3.scaleSqrt()
    .domain([0, d3.max(filteredData, d => d[encodeBy]) || 1])
    .range([2, 10]);

  // Axes
  const xAxis = d3.axisBottom(xScale).tickFormat(d => "$" + d);
  const yAxis = d3.axisLeft(yScale).tickFormat(d => "$" + d);

  g.append("g")
    .attr("class", "axis-line")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(xAxis)
    .append("text")
      .attr("x", innerWidth / 2)
      .attr("y", 40)
      .attr("fill", "currentColor")
      .text("Sales");

  g.append("g")
    .attr("class", "axis-line")
    .call(yAxis)
    .append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -innerHeight / 2)
      .attr("y", -50)
      .attr("fill", "currentColor")
      .text("Profit");

  // Zero line for profit
  if (minProfit < 0) {
    g.append("line")
      .attr("x1", 0)
      .attr("x2", innerWidth)
      .attr("y1", yScale(0))
      .attr("y2", yScale(0))
      .attr("stroke", "rgba(255,255,255,0.2)")
      .attr("stroke-dasharray", "4");
  }

  // Dots
  const dots = g.selectAll(".dot")
    .data(filteredData)
    .join("circle")
    .attr("class", "dot")
    .attr("cx", d => xScale(d.Sales))
    .attr("cy", d => yScale(d.Profit))
    .attr("r", d => rScale(d[encodeBy]))
    .attr("data-subcat", d => d.SubCategory);

  scatterSelection = dots;

  // Elaborate & Select Interaction
  dots.on("mouseover", (event, d) => {
    tooltip.classed("hidden", false)
      .html(`
        <strong>${d['Product Name']}</strong><br/>
        Category: ${d.Category} > ${d.SubCategory}<br/>
        Sales: ${fMoney(d.Sales)}<br/>
        Profit: ${fMoney(d.Profit)}<br/>
        ${encodeBy}: ${d[encodeBy]}
      `)
      .style("left", (event.pageX + 15) + "px")
      .style("top", (event.pageY - 28) + "px");
  })
  .on("mousemove", (event) => {
    tooltip.style("left", (event.pageX + 15) + "px")
      .style("top", (event.pageY - 28) + "px");
  })
  .on("mouseout", () => {
    tooltip.classed("hidden", true);
  })
  .on("click", function(event, d) {
    // Select Interaction
    const isSelected = d3.select(this).classed("highlighted");
    dots.classed("highlighted", false).classed("dimmed", true);
    if (!isSelected) {
      d3.select(this).classed("highlighted", true).classed("dimmed", false);
    } else {
      dots.classed("dimmed", false);
    }
  });
}

function updateBarChart() {
  const container = d3.select("#bar-chart").node();
  const width = container.clientWidth;
  const height = container.clientHeight;
  
  d3.select("#bar-chart").selectAll("svg").remove();

  // Aggregate data by SubCategory
  const rollups = d3.rollups(filteredData, v => d3.sum(v, d => d.Sales), d => d.SubCategory);
  let aggregated = Array.from(rollups, ([key, value]) => ({ SubCategory: key, Sales: value }));

  if (sortAscending) {
    aggregated.sort((a, b) => a.Sales - b.Sales);
  } else {
    aggregated.sort((a, b) => b.Sales - a.Sales);
  }

  // Top 15 SubCategories for cleaner view
  aggregated = aggregated.slice(0, 15);

  const svg = d3.select("#bar-chart").append("svg")
    .attr("width", width)
    .attr("height", height);

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const g = svg.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  // Scales
  const xScale = d3.scaleBand()
    .domain(aggregated.map(d => d.SubCategory))
    .range([0, innerWidth])
    .padding(0.2);

  const yScale = d3.scaleLinear()
    .domain([0, d3.max(aggregated, d => d.Sales) || 1])
    .range([innerHeight, 0])
    .nice();

  // Axes
  const xAxis = d3.axisBottom(xScale);
  const yAxis = d3.axisLeft(yScale).tickFormat(d => "$" + d3.format(".2s")(d));

  g.append("g")
    .attr("class", "axis-line")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(xAxis)
    .selectAll("text")
      .attr("transform", "rotate(-45)")
      .style("text-anchor", "end")
      .attr("dx", "-.8em")
      .attr("dy", ".15em");

  g.append("g")
    .attr("class", "axis-line")
    .call(yAxis)
    .append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -innerHeight / 2)
      .attr("y", -50)
      .attr("fill", "currentColor")
      .text("Total Sales");

  // Bars
  const bars = g.selectAll(".bar")
    .data(aggregated)
    .join("rect")
    .attr("class", "bar")
    .attr("x", d => xScale(d.SubCategory))
    .attr("y", d => yScale(d.Sales))
    .attr("width", xScale.bandwidth())
    .attr("height", d => innerHeight - yScale(d.Sales));

  // Connect Interaction (Brushing and Linking)
  bars.on("mouseover", (event, d) => {
    // Elaborate (Tooltip)
    tooltip.classed("hidden", false)
      .html(`
        <strong>${d.SubCategory}</strong><br/>
        Total Sales: ${fMoney(d.Sales)}
      `)
      .style("left", (event.pageX + 15) + "px")
      .style("top", (event.pageY - 28) + "px");

    // Connect: Highlight in Scatter Plot
    if (scatterSelection) {
      scatterSelection.classed("dimmed", point => point.SubCategory !== d.SubCategory);
      scatterSelection.filter(point => point.SubCategory === d.SubCategory).classed("highlighted", true);
    }
  })
  .on("mousemove", (event) => {
    tooltip.style("left", (event.pageX + 15) + "px")
      .style("top", (event.pageY - 28) + "px");
  })
  .on("mouseout", (event, d) => {
    tooltip.classed("hidden", true);
    if (scatterSelection) {
      scatterSelection.classed("dimmed", false).classed("highlighted", false);
    }
  });
}

init();
