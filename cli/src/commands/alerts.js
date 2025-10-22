import ora from 'ora';
import getApiClient from '../utils/api.js';
import {
  displayTable,
  displayJson,
  displaySuccess,
  displayInfo,
  formatDate,
  formatLevel
} from '../utils/display.js';

const listAlerts = async (options, command) => {
  const spinner = ora('Fetching alerts...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const params = {
      is_active: options.active || undefined,
      service_id: options.service,
      severity: options.severity
    };

    const alerts = await api.getAlerts(params);
    spinner.succeed('Alerts fetched successfully');

    const format = command.parent.parent.opts().format;
    if (format === 'json') {
      displayJson(alerts);
    } else {
      const columns = [
        { header: 'ID', accessor: (a) => a.id.substring(0, 8) },
        { header: 'Status', accessor: (a) => a.is_active ? 'Active' : 'Resolved' },
        { header: 'Severity', accessor: (a) => a.severity, formatter: formatLevel },
        { header: 'Service', accessor: (a) => a.service_name || '-' },
        { header: 'Title', accessor: (a) => a.title },
        { header: 'Triggered', accessor: (a) => formatDate(a.triggered_at) }
      ];
      displayTable(alerts, columns);
    }
  } catch (error) {
    spinner.fail('Failed to fetch alerts');
  }
};

const getAlert = async (id, options, command) => {
  const spinner = ora('Fetching alert...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const alert = await api.getAlert(id);
    spinner.succeed('Alert fetched successfully');
    displayJson(alert);
  } catch (error) {
    spinner.fail('Failed to fetch alert');
  }
};

const createAlert = async (options, command) => {
  displayInfo('Alert creation through CLI is not yet implemented');
};

const resolveAlert = async (id, options, command) => {
  const spinner = ora('Resolving alert...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    await api.resolveAlert(id);
    spinner.succeed('Alert resolved successfully');
  } catch (error) {
    spinner.fail('Failed to resolve alert');
  }
};

const deleteAlert = async (id, options, command) => {
  const spinner = ora('Deleting alert...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    await api.deleteAlert(id);
    spinner.succeed('Alert deleted successfully');
  } catch (error) {
    spinner.fail('Failed to delete alert');
  }
};

const alertStats = async (options, command) => {
  const spinner = ora('Fetching alert statistics...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const stats = await api.getAlertStats();
    spinner.succeed('Statistics fetched successfully');
    displayJson(stats);
  } catch (error) {
    spinner.fail('Failed to fetch statistics');
  }
};

export default {
  listAlerts,
  getAlert,
  createAlert,
  resolveAlert,
  deleteAlert,
  alertStats
};