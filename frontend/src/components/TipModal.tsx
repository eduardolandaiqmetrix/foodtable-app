"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Box,
  Typography,
  Button,
  TextField,
  Stack,
  Divider,
} from "@mui/material";

interface TipModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (tipAmount: number) => void;
  orderTotal: number;
}

export default function TipModal({
  isOpen,
  onClose,
  onConfirm,
  orderTotal,
}: TipModalProps) {
  const t = useTranslations("tip");
  const [selectedTip, setSelectedTip] = useState<number | null>(null);
  const [customTip, setCustomTip] = useState<string>("");
  const [isCustom, setIsCustom] = useState(false);

  const tipPercentages = [0, 10, 15, 18];

  const calculateTipAmount = (percentage: number): number => {
    return (orderTotal * percentage) / 100;
  };

  const handleTipSelect = (percentage: number) => {
    setSelectedTip(percentage);
    setIsCustom(false);
    setCustomTip("");
  };

  const handleCustomTipClick = () => {
    setIsCustom(true);
    setSelectedTip(null);
  };

  const handleCustomTipChange = (value: string) => {
    // Allow only numbers and one decimal point
    const regex = /^\d*\.?\d{0,2}$/;
    if (regex.test(value) || value === "") {
      setCustomTip(value);
    }
  };

  const handleConfirm = () => {
    let tipAmount = 0;

    if (isCustom) {
      tipAmount = parseFloat(customTip) || 0;
    } else if (selectedTip !== null) {
      tipAmount = calculateTipAmount(selectedTip);
    }

    // Ensure tip amount is not negative
    tipAmount = Math.max(0, tipAmount);

    onConfirm(tipAmount);
  };

  const getTotalWithTip = (): number => {
    let tipAmount = 0;

    if (isCustom) {
      tipAmount = parseFloat(customTip) || 0;
    } else if (selectedTip !== null) {
      tipAmount = calculateTipAmount(selectedTip);
    }

    return orderTotal + Math.max(0, tipAmount);
  };

  if (!isOpen) return null;

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          p: 1,
        },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Typography
          variant="h5"
          fontWeight="bold"
        >
          {t("title")}
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ mb: 3 }}
        >
          {t("description")}
        </Typography>

        <Box sx={{ mb: 3 }}>
          <Box
            sx={{
              bgcolor: "grey.50",
              borderRadius: 1,
              p: 2,
              mb: 2,
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              sx={{ mb: 1 }}
            >
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {t("orderTotal")}
              </Typography>
              <Typography
                variant="body2"
                fontWeight="semibold"
              >
                ${orderTotal.toFixed(2)}
              </Typography>
            </Stack>
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 1.5,
              mb: 2,
            }}
          >
            {tipPercentages.map((percentage) => (
              <Button
                key={percentage}
                variant={
                  selectedTip === percentage && !isCustom
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleTipSelect(percentage)}
                sx={{
                  py: 1.5,
                  flexDirection: "column",
                  height: "100%",
                }}
              >
                <Typography
                  variant="h6"
                  fontWeight="semibold"
                >
                  {percentage}%
                </Typography>
                {percentage > 0 && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    ${calculateTipAmount(percentage).toFixed(2)}
                  </Typography>
                )}
              </Button>
            ))}
          </Box>

          <Button
            variant={isCustom ? "contained" : "outlined"}
            onClick={handleCustomTipClick}
            fullWidth
            sx={{ py: 1.5, fontWeight: "semibold" }}
          >
            {t("customAmount")}
          </Button>

          {isCustom && (
            <Box sx={{ mt: 1.5 }}>
              <TextField
                type="text"
                inputMode="decimal"
                value={customTip}
                onChange={(e) => handleCustomTipChange(e.target.value)}
                placeholder="0.00"
                fullWidth
                autoFocus
                InputProps={{
                  startAdornment: (
                    <Typography sx={{ mr: 0.5, color: "text.secondary" }}>
                      $
                    </Typography>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    fontSize: "1.125rem",
                  },
                }}
              />
            </Box>
          )}

          <Box sx={{ mt: 3, pt: 2 }}>
            <Divider sx={{ mb: 2 }} />
            <Stack
              direction="row"
              justifyContent="space-between"
            >
              <Typography
                variant="h6"
                fontWeight="bold"
              >
                {t("totalWithTip")}
              </Typography>
              <Typography
                variant="h6"
                fontWeight="bold"
                color="primary"
              >
                ${getTotalWithTip().toFixed(2)}
              </Typography>
            </Stack>
          </Box>
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
        >
          <Button
            onClick={onClose}
            variant="outlined"
            fullWidth
            sx={{ py: 1.5, fontWeight: "semibold" }}
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isCustom && !customTip}
            variant="contained"
            fullWidth
            sx={{ py: 1.5, fontWeight: "semibold" }}
          >
            {t("continue")}
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
