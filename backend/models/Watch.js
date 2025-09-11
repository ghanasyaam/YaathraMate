class Watch {
  constructor(id, report, location, timestamp) {
    this.id = id;
    this.report = report;
    this.location = location;
    this.timestamp = timestamp || new Date().toISOString();
  }
}

module.exports = Watch;
