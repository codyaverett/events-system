import ora from 'ora';
import getApiClient from '../utils/api.js';
import {
  displayTable,
  displayJson,
  formatDate
} from '../utils/display.js';

const listMetrics = async (serviceId, options, command) => {
  const spinner = ora('Fetching metrics...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const params = {
      from: options.from,
      to: options.to,
      limit: parseInt(options.limit)
    };

    const metrics = await api.getMetrics(serviceId, params);
    spinner.succeed('Metrics fetched successfully');

    const format = command.parent.parent.opts().format;
    if (format === 'json') {
      displayJson(metrics);
    } else {
      const columns = [
        { header: 'Time', accessor: (m) => formatDate(m.recorded_at) },
        { header: 'CPU %', accessor: (m) => m.cpu_usage || '-' },
        { header: 'Memory %', accessor: (m) => m.memory_usage || '-' },
        { header: 'Disk %', accessor: (m) => m.disk_usage || '-' },
        { header: 'Requests', accessor: (m) => m.request_count || '-' },
        { header: 'Error Rate', accessor: (m) => m.error_rate || '-' },
        { header: 'Response (ms)', accessor: (m) => m.response_time_ms || '-' }
      ];
      displayTable(metrics, columns);
    }
  } catch (error) {
    spinner.fail('Failed to fetch metrics');
  }
};

const recordMetrics = async (serviceId, options, command) => {
  // This would be implemented with prompts for metric values
  console.log('Metric recording not yet implemented');
};

const latestMetrics = async (options, command) => {
  const spinner = ora('Fetching latest metrics...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const metrics = await api.getLatestMetrics();
    spinner.succeed('Latest metrics fetched successfully');

    const format = command.parent.parent.opts().format;
    if (format === 'json') {
      displayJson(metrics);
    } else {
      const columns = [
        { header: 'Service', accessor: (m) => m.service_name },
        { header: 'Status', accessor: (m) => m.status },
        { header: 'CPU %', accessor: (m) => m.cpu_usage || '-' },
        { header: 'Memory %', accessor: (m) => m.memory_usage || '-' },
        { header: 'Response (ms)', accessor: (m) => m.response_time_ms || '-' },
        { header: 'Last Update', accessor: (m) => formatDate(m.recorded_at) }
      ];
      displayTable(metrics, columns);
    }
  } catch (error) {
    spinner.fail('Failed to fetch latest metrics');
  }
};

const aggregateMetrics = async (options, command) => {
  const spinner = ora('Fetching aggregated metrics...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const params = {
      interval: options.interval,
      groupBy: options.groupBy
    };

    const metrics = await api.getAggregateMetrics(params);
    spinner.succeed('Aggregated metrics fetched successfully');
    displayJson(metrics);
  } catch (error) {
    spinner.fail('Failed to fetch aggregated metrics');
  }
};

export default {
  listMetrics,
  recordMetrics,
  latestMetrics,
  aggregateMetrics
};