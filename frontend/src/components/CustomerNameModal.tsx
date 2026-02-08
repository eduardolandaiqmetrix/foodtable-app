"use client";

import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Typography,
} from "@mui/material";

interface CustomerNameModalProps {
  isOpen: boolean;
  currentName: string | null;
  onSave: (name: string) => void;
  onClose: () => void;
}

export default function CustomerNameModal({
  isOpen,
  currentName,
  onSave,
  onClose,
}: CustomerNameModalProps) {
  const [name, setName] = useState(currentName || "");

  const handleSave = () => {
    const trimmedName = name.trim();
    if (trimmedName) {
      onSave(trimmedName);
    }
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Add Your Name (Optional)</DialogTitle>
      <DialogContent>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 3, mt: 1 }}
        >
          This helps the staff identify your order and will be used for all
          future orders from this session.
        </Typography>
        <TextField
          fullWidth
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name..."
          inputProps={{ maxLength: 50 }}
          autoFocus
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleSave}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
