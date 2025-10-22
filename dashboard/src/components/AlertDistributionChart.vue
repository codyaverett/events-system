<template>
  <div>
    <canvas ref="chartCanvas"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

const chartCanvas = ref(null);

onMounted(() => {
  new Chart(chartCanvas.value, {
    type: 'doughnut',
    data: {
      labels: ['Critical', 'Error', 'Warning', 'Info'],
      datasets: [{
        data: [2, 5, 8, 3],
        backgroundColor: [
          'rgb(239, 68, 68)',
          'rgb(251, 146, 60)',
          'rgb(251, 191, 36)',
          'rgb(59, 130, 246)'
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
});
</script>