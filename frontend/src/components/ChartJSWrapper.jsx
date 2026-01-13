import React from 'react'
import { Line, Bar, Pie } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend)

export default function ChartJSWrapper({ type = 'line', labels = [], values = [], options = {} }) {
  const data = {
    labels,
    datasets: [{ label: options.label || 'Nilai', data: values, backgroundColor: options.backgroundColor || '#003D7A', borderColor: options.borderColor || '#003D7A', fill: options.fill ?? true }]
  }

  if (type === 'line') return <div className="h-96"><Line data={data} options={{ maintainAspectRatio: false }} /></div>
  if (type === 'bar') return <div className="h-96"><Bar data={data} options={{ maintainAspectRatio: false }} /></div>
  if (type === 'pie') return <div className="h-96"><Pie data={data} options={{ maintainAspectRatio: false }} /></div>
  return null
}
