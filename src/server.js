'use strict';
const path = require('path');
const { createApp } = require('./app');

const port = Number(process.env.PORT) || 3000;
const { server } = createApp({
  dataDir: process.env.DATA_DIR || path.join(__dirname, '..', 'data'),
  difficulty: Number(process.env.POW_DIFFICULTY) || 3,
  officerCode: process.env.OFFICER_CODE || 'KRISHI-DEMO',
  developerCode: process.env.DEV_CODE || 'ROOT-DEV',
});

server.listen(port, () => console.log(`root running at http://localhost:${port}`));
