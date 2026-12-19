'use strict';
// Tiny JSON-file database for off-chain data (accounts, listings, orders, notices).

const fs = require('fs');
const path = require('path');

const EMPTY = {
  users: [], products: [], orders: [], notices: [], reads: {},
  posts: [], uploads: [], threads: [], messages: [], seeds: [],
  bookmarks: {}, topics: [], workers: [],
};

class Store {
  constructor(file) {
    this.file = file;
    this.data = structuredClone(EMPTY);
    if (file && fs.existsSync(file)) this.data = { ...this.data, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  }

  save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }

  get users() { return this.data.users; }
  get products() { return this.data.products; }
  get orders() { return this.data.orders; }
  get notices() { return this.data.notices; }
  get reads() { return this.data.reads; }
  get posts() { return this.data.posts; }
  get uploads() { return this.data.uploads; }
  get threads() { return this.data.threads; }
  get messages() { return this.data.messages; }
  get seeds() { return this.data.seeds; }
  get bookmarks() { return this.data.bookmarks; }
  get topics() { return this.data.topics; }
  get workers() { return this.data.workers; }
}

module.exports = { Store };
