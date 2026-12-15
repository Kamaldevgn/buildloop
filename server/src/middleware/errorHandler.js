export function errorHandler(error, _req, res, _next) {
  if (error?.code === 'LIMIT_FILE_SIZE')
    return res.status(413).json({ error: 'The uploaded file exceeds the size limit.' });
  if (error?.code === 'LIMIT_FILE_COUNT' || error?.code === 'LIMIT_UNEXPECTED_FILE')
    return res.status(400).json({ error: 'Upload up to 10 files at a time.' });
  console.error(error);

  if (error?.code === 11000) {
    return res.status(409).json({ error: 'That name is already in use.' });
  }
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ error: 'Some information is not valid.' });
  }

  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
