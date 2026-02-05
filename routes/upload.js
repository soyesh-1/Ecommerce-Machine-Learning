const path = require('path'); // <-- This line must be exactly 'path', all lowercase
const express = require('express');
const multer = require('multer');
const router = express.Router();

// --- Multer Storage Configuration ---
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/'); // Save files to the 'uploads/' directory
  },
  filename(req, file, cb) {
    // Create a unique filename to prevent files with the same name from overwriting each other
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  },
});

// --- File Type Check ---
function checkFileType(file, cb) {
  // Allowed extensions
  const filetypes = /jpg|jpeg|png|gif/;
  // Check the extension
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  // Check the mime type
  const mimetype = filetypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Error: Images Only!')); // Pass an error object
  }
}

// --- Initialize Multer Upload Middleware ---
const upload = multer({
  storage,
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

// --- The API Route ---
// @route   POST /api/upload
// @desc    Upload an image file
// @access  Private/Admin (we'll protect it later)
router.post('/', upload.single('image'), (req, res) => {
  // If upload is successful, req.file contains file information
  // We send back the path where the file was saved.
  // The path is formatted to be a valid web URL (using forward slashes).
  res.send({
    message: 'Image Uploaded Successfully',
    image: `/${req.file.path.replace(/\\/g, "/")}`,
  });
});

module.exports = router;
