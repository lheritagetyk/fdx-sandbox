const { v4: uuidv4 } = require('uuid');

function fdxHeaders(req, res, next) {
  // Echo back or generate x-fapi-interaction-id
  const interactionId = req.headers['x-fapi-interaction-id'] || uuidv4();
  res.set('x-fapi-interaction-id', interactionId);
  res.set('Content-Type', 'application/json');
  next();
}

module.exports = fdxHeaders;
