import inquirer from 'inquirer';
import ora from 'ora';
import chalk from 'chalk';
import getApiClient from '../utils/api.js';
import {
  displayTable,
  displayJson,
  displaySuccess,
  displayError,
  displayInfo,
  formatLevel,
  formatDate
} from '../utils/display.js';

const listEvents = async (options, command) => {
  const spinner = ora('Fetching events...').start();
  const api = getApiClient(command.parent.opts().apiUrl);

  try {
    const params = {
      service: options.service,
      level: options.level,
      tag: options.tag,
      limit: parseInt(options.limit)
    };

    const response = await api.getEvents(params);
    spinner.succeed('Events fetched successfully');

    const format = command.parent.opts().format;
    if (format === 'json') {
      displayJson(response.data);
    } else {
      const columns = [
        { header: 'ID', accessor: (e) => e.id.substring(0, 8) },
        { header: 'Time', accessor: (e) => formatDate(e.created_at) },
        { header: 'Service', accessor: (e) => e.service_name },
        { header: 'Level', accessor: (e) => e.level, formatter: formatLevel },
        { header: 'Title', accessor: (e) => e.title.substring(0, 50) },
        { header: 'Tags', accessor: (e) => e.tags?.join(', ') || '-' }
      ];

      displayTable(response.data, columns);
      displayInfo(`Total: ${response.pagination.total} events`);
    }
  } catch (error) {
    spinner.fail('Failed to fetch events');
  }
};

const createEvent = async (options, command) => {
  const api = getApiClient(command.parent.opts().apiUrl);

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'service_name',
      message: 'Service name:',
      validate: (input) => input.length > 0 || 'Service name is required'
    },
    {
      type: 'input',
      name: 'event_type',
      message: 'Event type:',
      default: 'custom'
    },
    {
      type: 'list',
      name: 'level',
      message: 'Level:',
      choices: ['debug', 'info', 'warning', 'error', 'critical'],
      default: 'info'
    },
    {
      type: 'input',
      name: 'title',
      message: 'Title:',
      validate: (input) => input.length > 0 || 'Title is required'
    },
    {
      type: 'input',
      name: 'message',
      message: 'Message (optional):'
    },
    {
      type: 'input',
      name: 'tags',
      message: 'Tags (comma-separated):',
      filter: (input) => input ? input.split(',').map(t => t.trim()) : []
    },
    {
      type: 'input',
      name: 'source',
      message: 'Source (optional):'
    }
  ]);

  const spinner = ora('Creating event...').start();

  try {
    const event = await api.createEvent(answers);
    spinner.succeed('Event created successfully');
    displaySuccess(`Event ID: ${event.id}`);
  } catch (error) {
    spinner.fail('Failed to create event');
  }
};

const getEvent = async (id, options, command) => {
  const spinner = ora('Fetching event...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    const event = await api.getEvent(id);
    spinner.succeed('Event fetched successfully');

    const format = command.parent.parent.opts().format;
    if (format === 'json') {
      displayJson(event);
    } else {
      console.log('\n' + chalk.cyan('Event Details'));
      console.log('─'.repeat(50));
      console.log(`${chalk.bold('ID:')} ${event.id}`);
      console.log(`${chalk.bold('Service:')} ${event.service_name}`);
      console.log(`${chalk.bold('Type:')} ${event.event_type}`);
      console.log(`${chalk.bold('Level:')} ${formatLevel(event.level)}`);
      console.log(`${chalk.bold('Title:')} ${event.title}`);
      console.log(`${chalk.bold('Message:')} ${event.message || '-'}`);
      console.log(`${chalk.bold('Tags:')} ${event.tags?.join(', ') || '-'}`);
      console.log(`${chalk.bold('Source:')} ${event.source || '-'}`);
      console.log(`${chalk.bold('Created:')} ${formatDate(event.created_at)}`);
      
      if (event.metadata) {
        console.log(`${chalk.bold('Metadata:')}`);
        console.log(JSON.stringify(event.metadata, null, 2));
      }
    }
  } catch (error) {
    spinner.fail('Failed to fetch event');
  }
};

const deleteEvent = async (id, options, command) => {
  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: `Are you sure you want to delete event ${id}?`,
      default: false
    }
  ]);

  if (!confirm) {
    displayInfo('Operation cancelled');
    return;
  }

  const spinner = ora('Deleting event...').start();
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  try {
    await api.deleteEvent(id);
    spinner.succeed('Event deleted successfully');
  } catch (error) {
    spinner.fail('Failed to delete event');
  }
};

const tagEvent = async (id, options, command) => {
  const api = getApiClient(command.parent.parent.opts().apiUrl);

  const spinner = ora('Fetching event...').start();
  
  try {
    const event = await api.getEvent(id);
    spinner.succeed('Event fetched');

    console.log(`Current tags: ${event.tags?.join(', ') || 'none'}`);

    const { tags } = await inquirer.prompt([
      {
        type: 'input',
        name: 'tags',
        message: 'New tags (comma-separated):',
        filter: (input) => input.split(',').map(t => t.trim())
      }
    ]);

    const updateSpinner = ora('Updating tags...').start();
    await api.updateEventTags(id, tags);
    updateSpinner.succeed('Tags updated successfully');
  } catch (error) {
    spinner.fail('Failed to update tags');
  }
};

const watchEvents = async (options, command) => {
  const api = getApiClient(command.parent.parent.opts().apiUrl);
  
  console.log(chalk.cyan('Watching events... (Press Ctrl+C to stop)'));
  console.log('─'.repeat(80));

  const fetchAndDisplay = async () => {
    try {
      const params = {
        service: options.service,
        level: options.level,
        limit: 10
      };

      const response = await api.getEvents(params);
      
      console.clear();
      console.log(chalk.cyan('Live Event Stream'));
      console.log('─'.repeat(80));
      
      response.data.forEach(event => {
        const time = new Date(event.created_at).toLocaleTimeString();
        const level = formatLevel(event.level);
        console.log(`[${time}] ${level} [${event.service_name}] ${event.title}`);
      });
    } catch (error) {
      displayError('Failed to fetch events');
    }
  };

  // Initial fetch
  await fetchAndDisplay();

  // Poll every 2 seconds
  setInterval(fetchAndDisplay, 2000);
};

export default {
  listEvents,
  createEvent,
  getEvent,
  deleteEvent,
  tagEvent,
  watchEvents
};