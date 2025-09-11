class Alert {
  constructor(id, title, location, description, timestamp) {
    this.id = id;
    this.title = title;
    this.location = location;
    this.description = description;
    this.timestamp = timestamp || new Date().toISOString();
  }
}

module.exports = Alert;
