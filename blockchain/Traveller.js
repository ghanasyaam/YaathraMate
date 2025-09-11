class Traveller {
  constructor({ idNumber, nationality, qrCode, pin}) {
    this.idNumber = idNumber;
    this.pin = pin;
    this.nationality = nationality;
    this.qrCode = qrCode;
  }
}

module.exports = Traveller;