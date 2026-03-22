const generateOTP = () => String(Math.floor(1000 + Math.random() * 9000));

const generateConfirmationCode = () => String(Math.floor(1000 + Math.random() * 9000));

module.exports = { generateOTP, generateConfirmationCode };
