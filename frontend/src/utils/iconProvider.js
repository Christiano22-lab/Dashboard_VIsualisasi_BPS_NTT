import { ChartBarIcon } from '@heroicons/react/24/solid'
import {
  FaChartPie,
  FaChartLine,
  FaMap,
} from 'react-icons/fa6'


const chartTypeIconMap = {
  bar: ChartBarIcon,
  'bar-horizontal': ChartBarIcon,
  pie: FaChartPie,
  donut: FaChartPie,
  line: FaChartLine,
  'line-area': FaChartLine,
  area: FaChartLine,
  choropleth: FaMap,
  map: FaMap,
  'spatial-map': FaMap,
  // Default fallback
  default: ChartBarIcon,
}

/**
 * Get icon component berdasarkan chart type
 * @param {string} chartType - Tipe chart (bar, pie, line, choropleth, etc)
 * @returns {React.Component} Icon component dari @heroicons/react/24/solid
 */
export const getChartIcon = (chartType) => {
  if (!chartType) return chartTypeIconMap.default

  const normalizedType = chartType.toLowerCase().trim()
  return chartTypeIconMap[normalizedType] || chartTypeIconMap.default
}

/**
 * Get semua icon map (untuk reference atau debugging)
 */
export const getChartTypeIconMap = () => chartTypeIconMap

export default getChartIcon
