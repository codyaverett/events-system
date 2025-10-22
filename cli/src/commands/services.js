import inquirer from 'inquirer';
import ora from 'ora';
import chalk from 'chalk';
import getApiClient from '../utils/api.js';
import {
  displayTable,
  displayJson,
  displaySuccess,
  displayInfo,
  formatStatus,
  formatDate
} from '../utils/display.js';

const listServices = async (options, command) => {
  const spinner = ora('Fetching services...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const services = await api.getServices();
    spinner.succeed('Services fetched successfully');

    const format = command.parent.parent.opts().format;
    if (format === 'json') {
      displayJson(services);
    } else {
      const columns = [
        { header: 'ID', accessor: (s) => s.id.substring(0, 8) },
        { header: 'Name', accessor: (s) => s.name },
        { header: 'Display Name', accessor: (s) => s.display_name },
        { header: 'Status', accessor: (s) => s.status, formatter: formatStatus },
        { header: 'Events (1h)', accessor: (s) => s.events_last_hour || 0 },
        { header: 'Alerts', accessor: (s) => s.active_alerts || 0 },
        { header: 'Last Seen', accessor: (s) => formatDate(s.last_seen) }
      ];

      displayTable(services, columns);
      displayInfo(`Total: ${services.length} services`);
    }
  } catch (error) {
    spinner.fail('Failed to fetch services');
  }
};

const getService = async (identifier, options, command) => {
  const spinner = ora('Fetching service...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const service = await api.getService(identifier);
    spinner.succeed('Service fetched successfully');

    const format = command.parent.parent.opts().format;
    if (format === 'json') {
      displayJson(service);
    } else {
      console.log('\n' + chalk.cyan('Service Details'));
      console.log('─'.repeat(50));
      console.log(`${chalk.bold('ID:')} ${service.id}`);
      console.log(`${chalk.bold('Name:')} ${service.name}`);
      console.log(`${chalk.bold('Display Name:')} ${service.display_name}`);
      console.log(`${chalk.bold('Description:')} ${service.description || '-'}`);
      console.log(`${chalk.bold('Status:')} ${formatStatus(service.status)}`);
      console.log(`${chalk.bold('Health Check URL:')} ${service.health_check_url || '-'}`);
      console.log(`${chalk.bold('Tags:')} ${service.tags?.join(', ') || '-'}`);
      console.log(`${chalk.bold('Last Seen:')} ${formatDate(service.last_seen)}`);
      console.log(`${chalk.bold('Events (1h):')} ${service.events_last_hour || 0}`);
      console.log(`${chalk.bold('Active Alerts:')} ${service.active_alerts || 0}`);
      console.log(`${chalk.bold('Created:')} ${formatDate(service.created_at)}`);
      console.log(`${chalk.bold('Updated:')} ${formatDate(service.updated_at)}`);
    }
  } catch (error) {
    spinner.fail('Failed to fetch service');
  }
};

const createService = async (options, command) => {
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Service name (unique identifier):',
      validate: (input) => {
        if (!input) return 'Service name is required';
        if (!/^[a-z0-9-]+$/.test(input)) {
          return 'Service name must contain only lowercase letters, numbers, and hyphens';
        }
        return true;
      }
    },
    {
      type: 'input',
      name: 'display_name',
      message: 'Display name:',
      default: (answers) => answers.name
    },
    {
      type: 'input',
      name: 'description',
      message: 'Description (optional):'
    },
    {
      type: 'input',
      name: 'health_check_url',
      message: 'Health check URL (optional):'
    },
    {
      type: 'input',
      name: 'tags',
      message: 'Tags (comma-separated):',
      filter: (input) => input ? input.split(',').map(t => t.trim()) : []
    }
  ]);

  const spinner = ora('Creating service...').start();

  try {
    const service = await api.createService(answers);
    spinner.succeed('Service created successfully');
    displaySuccess(`Service ID: ${service.id}`);
  } catch (error) {
    spinner.fail('Failed to create service');
  }
};

const updateService = async (id, options, command) => {
  const api = getApiClient(command.parent.parent.opts().apiUrl);
  
  const spinner = ora('Fetching service...').start();
  
  try {
    const service = await api.getService(id);
    spinner.succeed('Service fetched');

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'display_name',
        message: 'Display name:',
        default: service.display_name
      },
      {
        type: 'input',
        name: 'description',
        message: 'Description:',
        default: service.description
      },
      {
        type: 'input',
        name: 'health_check_url',
        message: 'Health check URL:',
        default: service.health_check_url
      },
      {
        type: 'input',
        name: 'tags',
        message: 'Tags (comma-separated):',
        default: service.tags?.join(', '),
        filter: (input) => input ? input.split(',').map(t => t.trim()) : []
      }
    ]);

    const updateSpinner = ora('Updating service...').start();
    await api.updateService(id, answers);
    updateSpinner.succeed('Service updated successfully');
  } catch (error) {
    spinner.fail('Failed to update service');
  }
};

const updateStatus = async (id, status, options, command) => {
  const validStatuses = ['healthy', 'degraded', 'down', 'unknown'];
  
  if (!validStatuses.includes(status)) {
    displayError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    return;
  }

  const spinner = ora('Updating service status...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    await api.updateServiceStatus(id, status);
    spinner.succeed(`Service status updated to ${formatStatus(status)}`);
  } catch (error) {
    spinner.fail('Failed to update service status');
  }
};

const deleteService = async (id, options, command) => {
  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: `Are you sure you want to delete service ${id}?`,
      default: false
    }
  ]);

  if (!confirm) {
    displayInfo('Operation cancelled');
    return;
  }

  const spinner = ora('Deleting service...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    await api.deleteService(id);
    spinner.succeed('Service deleted successfully');
  } catch (error) {
    spinner.fail('Failed to delete service');
  }
};

const healthOverview = async (options, command) => {
  const spinner = ora('Fetching health overview...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const overview = await api.getServiceHealth();
    spinner.succeed('Health overview fetched successfully');

    const format = command.parent.parent.opts().format;
    if (format === 'json') {
      displayJson(overview);
    } else {
      console.log('\n' + chalk.cyan('Service Health Overview'));
      console.log('─'.repeat(50));
      
      const total = overview.total_services || 0;
      const healthy = overview.healthy || 0;
      const degraded = overview.degraded || 0;
      const down = overview.down || 0;
      const unknown = overview.unknown || 0;
      const recentlyActive = overview.recently_active || 0;
      
      const healthPercentage = total > 0 ? Math.round((healthy / total) * 100) : 0;
      
      console.log(`${chalk.bold('Total Services:')} ${total}`);
      console.log(`${chalk.bold('Health Score:')} ${healthPercentage}%`);
      console.log('');
      console.log(`${chalk.green('● Healthy:')} ${healthy}`);
      console.log(`${chalk.yellow('● Degraded:')} ${degraded}`);
      console.log(`${chalk.red('● Down:')} ${down}`);
      console.log(`${chalk.gray('● Unknown:')} ${unknown}`);
      console.log('');
      console.log(`${chalk.bold('Recently Active:')} ${recentlyActive} services (last 5 min)`);
      
      // Visual health bar
      const barLength = 30;
      const healthyBars = Math.round((healthy / total) * barLength);
      const degradedBars = Math.round((degraded / total) * barLength);
      const downBars = Math.round((down / total) * barLength);
      
      console.log('\n' + chalk.bold('Health Distribution:'));
      console.log('[' + 
        chalk.green('█'.repeat(healthyBars)) +
        chalk.yellow('█'.repeat(degradedBars)) +
        chalk.red('█'.repeat(downBars)) +
        chalk.gray('░'.repeat(barLength - healthyBars - degradedBars - downBars)) +
        ']'
      );
    }
  } catch (error) {
    spinner.fail('Failed to fetch health overview');
  }
};

export default {
  listServices,
  getService,
  createService,
  updateService,
  updateStatus,
  deleteService,
  healthOverview
};