const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,            
  },
  title:        { type: String, required: true, trim: true },
  inputText:    { type: String, required: true },
  operation:    {
    type: String,
    enum: ['uppercase', 'lowercase', 'reverse', 'word_count'],
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'running', 'success', 'failed'],
    default: 'pending',
    index: true,            
  },
  result:       { type: String, default: null },
  errorMessage: { type: String, default: null },
  logs:         [{ type: String }],
}, { timestamps: true });

module.exports = mongoose.model('Task', TaskSchema);