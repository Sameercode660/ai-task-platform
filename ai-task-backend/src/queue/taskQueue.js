const { Queue } = require('bullmq');
const redisConnection = require('../config/redis');



const taskQueue = new Queue('task-processing', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,                    // retry failed jobs up to 3 times
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,          // keep last 100 completed jobs
    removeOnFail: 200,              // keep last 200 failed jobs
  },
});

module.exports = taskQueue;