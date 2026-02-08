"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import api from "@/lib/api";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControlLabel,
  Checkbox,
  CircularProgress,
  Stack,
  Alert,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

interface Tax {
  id: string;
  name: string;
  rate: number;
}

interface FeeTax {
  id: string;
  taxId: string;
  tax: Tax;
}

interface Fee {
  id: string;
  title: string;
  amount: number;
  isActive: boolean;
  feeTaxes: FeeTax[];
}

export default function FeesPage() {
  const t = useTranslations();
  const [fees, setFees] = useState<Fee[]>([]);
  const [taxes, setTaxes] = useState<Tax[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingFee, setEditingFee] = useState<Fee | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    taxIds: [] as string[],
    isActive: true,
  });

  useEffect(() => {
    fetchFees();
    fetchTaxes();
  }, []);

  const fetchFees = async () => {
    try {
      const res = await api.get("/admin/fees");
      setFees(res.data);
    } catch (error) {
      console.error("Error fetching fees:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTaxes = async () => {
    try {
      const res = await api.get("/admin/taxes");
      setTaxes(res.data);
    } catch (error) {
      console.error("Error fetching taxes:", error);
    }
  };

  const handleAddFee = () => {
    setEditingFee(null);
    setFormData({
      title: "",
      amount: "",
      taxIds: [],
      isActive: true,
    });
    setShowModal(true);
  };

  const handleEditFee = (fee: Fee) => {
    setEditingFee(fee);
    setFormData({
      title: fee.title,
      amount: fee.amount.toString(),
      taxIds: fee.feeTaxes.map((ft) => ft.taxId),
      isActive: fee.isActive,
    });
    setShowModal(true);
  };

  const handleSaveFee = async () => {
    try {
      const payload = {
        title: formData.title,
        amount: parseFloat(formData.amount),
        taxIds: formData.taxIds,
        isActive: formData.isActive,
      };

      if (editingFee) {
        await api.patch(`/admin/fees/${editingFee.id}`, payload);
        alert(t("fees.feeUpdated"));
      } else {
        await api.post("/admin/fees", payload);
        alert(t("fees.feeAdded"));
      }

      setShowModal(false);
      fetchFees();
    } catch (error) {
      console.error("Error saving fee:", error);
      alert(t("fees.feeError"));
    }
  };

  const handleDeleteFee = async (feeId: string) => {
    if (!confirm(t("fees.deleteConfirmation"))) return;

    try {
      await api.delete(`/admin/fees/${feeId}`);
      alert(t("fees.feeDeleted"));
      fetchFees();
    } catch (error) {
      console.error("Error deleting fee:", error);
      alert(t("fees.feeError"));
    }
  };

  const toggleTax = (taxId: string) => {
    setFormData((prev) => ({
      ...prev,
      taxIds: prev.taxIds.includes(taxId)
        ? prev.taxIds.filter((id) => id !== taxId)
        : [...prev.taxIds, taxId],
    }));
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 3, sm: 6 } }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography
            variant="h4"
            component="h1"
            fontWeight="bold"
          >
            {t("fees.title")}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            mt={0.5}
          >
            {t("fees.description") ||
              "Manage fees that can be applied to orders"}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddFee}
          fullWidth
          sx={{ display: { xs: "flex", sm: "inline-flex" } }}
        >
          {t("fees.addFee")}
        </Button>
      </Stack>

      {fees.length === 0 && (
        <Alert
          severity="info"
          sx={{ mt: 3 }}
        >
          No fees configured yet. Click "Add Fee" to create one.
        </Alert>
      )}

      <Stack spacing={2}>
        {fees.map((fee) => (
          <Card key={fee.id}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
                spacing={2}
              >
                <Box flex={1}>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                    mb={1}
                  >
                    <Typography
                      variant="h6"
                      component="h3"
                    >
                      {fee.title}
                    </Typography>
                    <Chip
                      label={fee.isActive ? "Active" : "Inactive"}
                      color={fee.isActive ? "success" : "error"}
                      size="small"
                    />
                  </Stack>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    Amount: ${Number(fee.amount).toFixed(2)}
                  </Typography>
                  {fee.feeTaxes.length > 0 && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 0.5 }}
                    >
                      Taxes:{" "}
                      {fee.feeTaxes
                        .map(
                          (ft) =>
                            `${ft.tax.name} (${Number(ft.tax.rate).toFixed(2)}%)`,
                        )
                        .join(", ")}
                    </Typography>
                  )}
                </Box>
                <Stack
                  direction="row"
                  spacing={1}
                >
                  <Button
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => handleEditFee(fee)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => handleDeleteFee(fee.id)}
                  >
                    Delete
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      <Dialog
        open={showModal}
        onClose={() => setShowModal(false)}
        maxWidth="sm"
        fullWidth
        fullScreen={false}
      >
        <DialogTitle>
          {editingFee ? t("fees.editFee") : t("fees.addFee")}
        </DialogTitle>
        <DialogContent>
          <Stack
            spacing={3}
            sx={{ mt: 2 }}
          >
            <TextField
              label={t("fees.feeTitle") || "Fee Title"}
              required
              fullWidth
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="e.g., Service Charge"
            />

            <TextField
              label={`${t("fees.amount") || "Amount"} ($)`}
              type="number"
              required
              fullWidth
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              placeholder="0.00"
              inputProps={{ step: "0.01", min: "0" }}
              helperText="Enter the fixed fee amount in dollars"
            />

            <Box>
              <Typography
                variant="subtitle2"
                gutterBottom
              >
                {t("fees.selectTaxes") || "Select Taxes (Optional)"}
              </Typography>
              <Card
                variant="outlined"
                sx={{ maxHeight: 200, overflow: "auto", p: 2 }}
              >
                {taxes.length === 0 ? (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    No taxes available
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {taxes.map((tax) => (
                      <FormControlLabel
                        key={tax.id}
                        control={
                          <Checkbox
                            checked={formData.taxIds.includes(tax.id)}
                            onChange={() => toggleTax(tax.id)}
                          />
                        }
                        label={`${tax.name} (${Number(tax.rate).toFixed(2)}%)`}
                      />
                    ))}
                  </Stack>
                )}
              </Card>
            </Box>

            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData({ ...formData, isActive: e.target.checked })
                  }
                />
              }
              label={
                <Box>
                  <Typography
                    variant="body2"
                    fontWeight="medium"
                  >
                    Active
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    Only active fees will be applied to orders
                  </Typography>
                </Box>
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveFee}
            disabled={!formData.title || !formData.amount}
          >
            {editingFee ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
