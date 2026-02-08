"use client";

import { useParams, useRouter } from "next/navigation";
import { useCartStore } from "@/store/cartStore";
import { useSessionStore } from "@/store/sessionStore";
import api from "@/lib/api";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import CustomerNameModal from "@/components/CustomerNameModal";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Stack,
  Divider,
  Alert,
  CircularProgress,
  IconButton,
  Chip,
  Snackbar,
} from "@mui/material";
import {
  ShoppingCart as ShoppingCartIcon,
  Add as AddIcon,
  Person as PersonIcon,
  Delete as DeleteIcon,
  AccessTime as AccessTimeIcon,
  NotificationsActive as NotificationsActiveIcon,
  CheckCircle as CheckCircleIcon,
} from "@mui/icons-material";

export default function CartPage() {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const { restaurantId, qrToken } = params;
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const getSubtotal = useCartStore((state) => state.getSubtotal);
  const tableId = useSessionStore((state) => state.tableId);
  const customerName = useSessionStore((state) => state.customerName);
  const setCustomerName = useSessionStore((state) => state.setCustomerName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showNameModal, setShowNameModal] = useState(false);
  const [callingStaff, setCallingStaff] = useState(false);
  const [showStaffCalledMessage, setShowStaffCalledMessage] = useState(false);
  const t = useTranslations("cart");

  const { data: estimate } = useQuery({
    queryKey: ["queue-estimate", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/menu/${restaurantId}/queue-estimate`);
      return response.data;
    },
    refetchInterval: 15000,
    enabled: items.length > 0,
  });

  // Fetch menu items with tax information
  const { data: menuItemsWithTaxes } = useQuery({
    queryKey: ["cart-menu-items", items.map((i) => i.menuItemId)],
    queryFn: async () => {
      if (items.length === 0) return [];
      const menuItemIds = items.map((i) => i.menuItemId);
      const promises = menuItemIds.map((id) =>
        api.get(`/menu/item/${id}`).then((res) => res.data),
      );
      return Promise.all(promises);
    },
    enabled: items.length > 0,
  });

  // Fetch sub-menu items details
  const { data: allSubMenuItems } = useQuery({
    queryKey: ["sub-menu-items", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/menu/${restaurantId}/sub-items`);
      return response.data;
    },
    enabled: items.some(
      (item) => item.subMenuItems && item.subMenuItems.length > 0,
    ),
  });

  // Fetch active fees for the restaurant
  const { data: activeFees } = useQuery({
    queryKey: ["active-fees", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/menu/${restaurantId}/active-fees`);
      return response.data;
    },
  });

  const { data: qrData } = useQuery({
    queryKey: ["qr-validate", restaurantId, qrToken],
    queryFn: async () => {
      const response = await api.get(`/menu/qr/${restaurantId}/${qrToken}`);
      return response.data;
    },
  });

  const actualTableId = tableId || qrData?.id;

  const handleCallStaff = async () => {
    if (callingStaff || !actualTableId) return;

    setCallingStaff(true);
    try {
      await api.post(`/order/table/${actualTableId}/call-staff`);
      setShowStaffCalledMessage(true);
      setTimeout(() => {
        setShowStaffCalledMessage(false);
      }, 5000);
    } catch (error) {
      console.error("Error calling staff:", error);
      alert("Failed to call staff. Please try again.");
    } finally {
      setCallingStaff(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!actualTableId) {
      setError("No active table session");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Always create a new order when placing from cart
      const orderRes = await api.post(`/order/table/${actualTableId}/new`, {
        customerName: customerName || undefined,
      });
      const orderId = orderRes.data.id;

      // Add all cart items to the new order
      for (const item of items) {
        await api.post(`/order/${orderId}/items`, {
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          notes: item.notes,
          allergies: item.allergies,
          subMenuItems: item.subMenuItems,
        });
      }

      // Clear cart
      clearCart();

      // Redirect to orders page to view all orders
      router.push(`/${locale}/r/${restaurantId}/t/${qrToken}/orders`);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to place order");
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "grey.50",
          px: 2,
        }}
      >
        <Stack
          alignItems="center"
          spacing={2}
        >
          <ShoppingCartIcon sx={{ fontSize: 64, color: "text.secondary" }} />
          <Typography
            color="text.secondary"
            textAlign="center"
          >
            {t("empty")}
          </Typography>
          <Button
            variant="contained"
            onClick={() =>
              router.push(`/${locale}/r/${restaurantId}/t/${qrToken}/menu`)
            }
          >
            {t("browseMenu")}
          </Button>
        </Stack>
      </Box>
    );
  }

  // Calculate taxes and subtotals properly based on inclusive/non-inclusive
  let subtotalBeforeTax = 0;
  let taxTotal = 0;
  const taxBreakdown: {
    [key: string]: {
      name: string;
      rate: number;
      amount: number;
      isInclusive: boolean;
    };
  } = {};
  const itemsWithTaxInfo: any[] = [];

  if (menuItemsWithTaxes) {
    items.forEach((cartItem) => {
      const menuItem = menuItemsWithTaxes.find(
        (mi: any) => mi.id === cartItem.menuItemId,
      );

      // Calculate price including sub-items
      let itemPriceWithSubItems = cartItem.price;
      const subItemsData: any[] = [];

      if (
        cartItem.subMenuItems &&
        cartItem.subMenuItems.length > 0 &&
        allSubMenuItems
      ) {
        cartItem.subMenuItems.forEach((subItem) => {
          const subMenuItemData = allSubMenuItems.find(
            (si: any) => si.id === subItem.subMenuItemId,
          );
          if (subMenuItemData) {
            itemPriceWithSubItems += subMenuItemData.price * subItem.quantity;
            subItemsData.push({
              ...subMenuItemData,
              orderedQuantity: subItem.quantity,
            });
          }
        });
      }

      let itemBasePrice = itemPriceWithSubItems;
      let itemTaxAmount = 0;
      const itemTaxes: any[] = [];
      const taxMap = new Map();

      // Process menu item taxes
      if (menuItem && menuItem.taxes) {
        menuItem.taxes.forEach((mt: any) => {
          const taxRate = Number(mt.tax.rate);
          const isInclusive = mt.tax.isInclusive;
          let taxAmount = 0;

          if (isInclusive) {
            const taxMultiplier = 1 + taxRate / 100;
            const basePrice = cartItem.price / taxMultiplier;
            taxAmount = (cartItem.price - basePrice) * cartItem.quantity;
            itemBasePrice -= cartItem.price - basePrice;
          } else {
            taxAmount = (cartItem.price * cartItem.quantity * taxRate) / 100;
          }

          const taxKey = mt.tax.id;
          if (!taxMap.has(taxKey)) {
            taxMap.set(taxKey, {
              name: mt.tax.name,
              rate: taxRate,
              amount: 0,
              isInclusive,
            });
          }
          taxMap.get(taxKey).amount += taxAmount;
        });
      }

      // Process sub-menu item taxes
      subItemsData.forEach((subItemData) => {
        if (subItemData.taxes && subItemData.taxes.length > 0) {
          subItemData.taxes.forEach((st: any) => {
            const taxRate = Number(st.tax.rate);
            const isInclusive = st.tax.isInclusive;
            let taxAmount = 0;

            if (isInclusive) {
              const taxMultiplier = 1 + taxRate / 100;
              const basePrice = subItemData.price / taxMultiplier;
              taxAmount =
                (subItemData.price - basePrice) *
                subItemData.orderedQuantity *
                cartItem.quantity;
              itemBasePrice -=
                (subItemData.price - basePrice) * subItemData.orderedQuantity;
            } else {
              taxAmount =
                (subItemData.price *
                  subItemData.orderedQuantity *
                  cartItem.quantity *
                  taxRate) /
                100;
            }

            const taxKey = st.tax.id;
            if (!taxMap.has(taxKey)) {
              taxMap.set(taxKey, {
                name: st.tax.name,
                rate: taxRate,
                amount: 0,
                isInclusive,
              });
            }
            taxMap.get(taxKey).amount += taxAmount;
          });
        }
      });

      // Convert tax map to array and update totals
      taxMap.forEach((tax, taxKey) => {
        itemTaxAmount += tax.amount;
        itemTaxes.push(tax);

        if (taxBreakdown[taxKey]) {
          taxBreakdown[taxKey].amount += tax.amount;
        } else {
          taxBreakdown[taxKey] = { ...tax };
        }

        taxTotal += tax.amount;
      });

      subtotalBeforeTax += itemBasePrice * cartItem.quantity;
      itemsWithTaxInfo.push({
        ...cartItem,
        basePrice: itemBasePrice,
        taxAmount: itemTaxAmount,
        taxes: itemTaxes,
      });
    });
  } else {
    // Fallback if menu items haven't loaded yet
    subtotalBeforeTax = getSubtotal();
  }

  const total = subtotalBeforeTax + taxTotal;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "grey.50", pb: 20 }}>
      <Container
        maxWidth="md"
        sx={{ py: { xs: 2, sm: 3 } }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
        >
          <Typography
            variant="h5"
            component="h1"
            fontWeight="bold"
          >
            {t("title")}
          </Typography>
          <Button
            size="small"
            onClick={() =>
              router.push(`/${locale}/r/${restaurantId}/t/${qrToken}/menu`)
            }
            startIcon={<AddIcon />}
          >
            {t("addMore")}
          </Button>
        </Stack>

        {/* Customer Name Section */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <PersonIcon color="action" />
                <Box>
                  {customerName ? (
                    <Box>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        component="span"
                      >
                        Order for:{" "}
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                        component="span"
                      >
                        {customerName}
                      </Typography>
                    </Box>
                  ) : (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      No name added
                    </Typography>
                  )}
                </Box>
              </Stack>
              <Button
                size="small"
                onClick={() => setShowNameModal(true)}
              >
                {customerName ? "Edit" : "+ Add Name"}
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
          >
            {error}
          </Alert>
        )}

        <Card sx={{ mb: 2 }}>
          <Stack divider={<Divider />}>
            {(itemsWithTaxInfo.length > 0 ? itemsWithTaxInfo : items).map(
              (item: any, index: number) => {
                const hasLoadedTaxes = itemsWithTaxInfo.length > 0;
                const itemKey = `${item.menuItemId}-${index}`;
                return (
                  <CardContent key={itemKey}>
                    <Stack
                      direction="row"
                      spacing={2}
                      alignItems="flex-start"
                    >
                      {item.imageUrl && (
                        <Box
                          component="img"
                          src={
                            item.imageUrl.startsWith("/")
                              ? `http://localhost:4000${item.imageUrl}`
                              : item.imageUrl
                          }
                          alt={item.name}
                          sx={{
                            width: 64,
                            height: 64,
                            objectFit: "cover",
                            borderRadius: 2,
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <Box
                        flex={1}
                        minWidth={0}
                      >
                        <Typography
                          variant="subtitle1"
                          fontWeight="600"
                        >
                          {item.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          {t("quantity")}: {item.quantity}
                        </Typography>
                        {item.subMenuItems &&
                          item.subMenuItems.length > 0 &&
                          allSubMenuItems && (
                            <Box
                              ml={2}
                              mt={0.5}
                            >
                              {item.subMenuItems.map((subItem: any) => {
                                const subMenuItemData = allSubMenuItems.find(
                                  (si: any) => si.id === subItem.subMenuItemId,
                                );
                                return subMenuItemData ? (
                                  <Typography
                                    key={subItem.subMenuItemId}
                                    variant="caption"
                                    display="block"
                                    color="text.secondary"
                                  >
                                    + {subMenuItemData.name} (×
                                    {subItem.quantity}) +$
                                    {(
                                      subMenuItemData.price * subItem.quantity
                                    ).toFixed(2)}
                                  </Typography>
                                ) : null;
                              })}
                            </Box>
                          )}
                        {item.notes && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            mt={0.5}
                          >
                            {t("notes")}: {item.notes}
                          </Typography>
                        )}
                        {item.allergies && (
                          <Typography
                            variant="body2"
                            color="error"
                            mt={0.5}
                          >
                            {t("allergies")}: {item.allergies}
                          </Typography>
                        )}
                      </Box>
                      <Stack
                        alignItems="flex-end"
                        minWidth={80}
                      >
                        {hasLoadedTaxes &&
                        item.taxes &&
                        item.taxes.length > 0 ? (
                          <>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              $
                              {(() => {
                                let itemPriceWithSubItems = item.price;
                                if (
                                  item.subMenuItems &&
                                  item.subMenuItems.length > 0 &&
                                  allSubMenuItems
                                ) {
                                  item.subMenuItems.forEach((subItem: any) => {
                                    const subMenuItemData =
                                      allSubMenuItems.find(
                                        (si: any) =>
                                          si.id === subItem.subMenuItemId,
                                      );
                                    if (subMenuItemData) {
                                      itemPriceWithSubItems +=
                                        subMenuItemData.price *
                                        subItem.quantity;
                                    }
                                  });
                                }
                                return (
                                  itemPriceWithSubItems * item.quantity
                                ).toFixed(2);
                              })()}
                            </Typography>
                            {item.taxes.map((tax: any, idx: number) => (
                              <Typography
                                key={idx}
                                variant="caption"
                                color="text.secondary"
                              >
                                {tax.isInclusive ? "incl." : "+"} {tax.name} (
                                {tax.rate}%): ${tax.amount.toFixed(2)}
                              </Typography>
                            ))}
                            <Typography
                              variant="body1"
                              fontWeight="bold"
                              mt={0.5}
                            >
                              $
                              {(
                                (() => {
                                  let itemPriceWithSubItems = item.price;
                                  if (
                                    item.subMenuItems &&
                                    item.subMenuItems.length > 0 &&
                                    allSubMenuItems
                                  ) {
                                    item.subMenuItems.forEach(
                                      (subItem: any) => {
                                        const subMenuItemData =
                                          allSubMenuItems.find(
                                            (si: any) =>
                                              si.id === subItem.subMenuItemId,
                                          );
                                        if (subMenuItemData) {
                                          itemPriceWithSubItems +=
                                            subMenuItemData.price *
                                            subItem.quantity;
                                        }
                                      },
                                    );
                                  }
                                  return itemPriceWithSubItems * item.quantity;
                                })() + item.taxAmount
                              ).toFixed(2)}
                            </Typography>
                          </>
                        ) : (
                          <Typography
                            variant="body1"
                            fontWeight="bold"
                          >
                            $
                            {(() => {
                              let itemPriceWithSubItems = item.price;
                              if (
                                item.subMenuItems &&
                                item.subMenuItems.length > 0 &&
                                allSubMenuItems
                              ) {
                                item.subMenuItems.forEach((subItem: any) => {
                                  const subMenuItemData = allSubMenuItems.find(
                                    (si: any) =>
                                      si.id === subItem.subMenuItemId,
                                  );
                                  if (subMenuItemData) {
                                    itemPriceWithSubItems +=
                                      subMenuItemData.price * subItem.quantity;
                                  }
                                });
                              }
                              return (
                                itemPriceWithSubItems * item.quantity
                              ).toFixed(2);
                            })()}
                          </Typography>
                        )}
                        <Button
                          size="small"
                          color="error"
                          onClick={() => removeItem(index)}
                          sx={{ mt: 0.5 }}
                        >
                          {t("remove")}
                        </Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                );
              },
            )}
          </Stack>
        </Card>

        {estimate && estimate.estimatedMinutes !== undefined && (
          <Alert
            severity="info"
            icon={<AccessTimeIcon />}
            sx={{ mb: 2 }}
          >
            <Stack>
              <Typography
                variant="subtitle2"
                fontWeight="600"
              >
                {t("estimatedWaitTime")}
              </Typography>
              <Typography variant="body2">
                {estimate.estimatedMinutes >= 60
                  ? `${Math.floor(estimate.estimatedMinutes / 60)} ${t("hours")} ${estimate.estimatedMinutes % 60} ${t("minutes")}`
                  : `${estimate.estimatedMinutes} ${t("minutes")}`}
              </Typography>
              {estimate.activeOrders > 0 && (
                <Typography variant="caption">
                  {estimate.activeOrders}{" "}
                  {estimate.activeOrders > 1
                    ? t("ordersAheadPlural")
                    : t("ordersAhead")}{" "}
                  {t("aheadOfYou")}
                </Typography>
              )}
            </Stack>
          </Alert>
        )}

        <Card>
          <CardContent>
            <Stack spacing={1.5}>
              <Stack
                direction="row"
                justifyContent="space-between"
              >
                <Typography>{t("subtotal")}</Typography>
                <Typography>${subtotalBeforeTax.toFixed(2)}</Typography>
              </Stack>
              {Object.values(taxBreakdown).map((tax, index) => (
                <Stack
                  key={index}
                  direction="row"
                  justifyContent="space-between"
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {tax.isInclusive ? `${t("included")}: ` : ""}
                    {tax.name} ({tax.rate}%)
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    ${tax.amount.toFixed(2)}
                  </Typography>
                </Stack>
              ))}
              {activeFees && activeFees.length > 0 && (
                <Box
                  sx={{ borderTop: 1, borderColor: "divider", pt: 2, mt: 1 }}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontStyle="italic"
                    display="block"
                    mb={1}
                  >
                    The following fees will be added when you pay:
                  </Typography>
                  {activeFees.map((fee: any) => {
                    const feeAmount = Number(fee.amount);
                    let feeTaxAmount = 0;

                    if (fee.feeTaxes && fee.feeTaxes.length > 0) {
                      fee.feeTaxes.forEach((ft: any) => {
                        const taxRate = Number(ft.tax.rate);
                        if (ft.tax.isInclusive) {
                          const taxMultiplier = 1 + taxRate / 100;
                          const basePrice = feeAmount / taxMultiplier;
                          feeTaxAmount += feeAmount - basePrice;
                        } else {
                          feeTaxAmount += (feeAmount * taxRate) / 100;
                        }
                      });
                    }

                    return (
                      <Stack
                        key={fee.id}
                        spacing={0.5}
                        mb={1}
                      >
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                        >
                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            {fee.title} (per payment)
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            ${feeAmount.toFixed(2)}
                          </Typography>
                        </Stack>
                        {fee.feeTaxes && fee.feeTaxes.length > 0 && (
                          <Box ml={2}>
                            {fee.feeTaxes.map((ft: any) => {
                              const taxRate = Number(ft.tax.rate);
                              let taxAmount = 0;
                              if (ft.tax.isInclusive) {
                                const taxMultiplier = 1 + taxRate / 100;
                                const basePrice = feeAmount / taxMultiplier;
                                taxAmount = feeAmount - basePrice;
                              } else {
                                taxAmount = (feeAmount * taxRate) / 100;
                              }
                              return (
                                <Stack
                                  key={ft.id}
                                  direction="row"
                                  justifyContent="space-between"
                                >
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {ft.tax.isInclusive ? "incl. " : "+ "}
                                    {ft.tax.name} ({taxRate.toFixed(2)}%)
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    ${taxAmount.toFixed(2)}
                                  </Typography>
                                </Stack>
                              );
                            })}
                          </Box>
                        )}
                      </Stack>
                    );
                  })}
                </Box>
              )}
              <Divider />
              <Stack
                direction="row"
                justifyContent="space-between"
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  {t("total")}
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  ${total.toFixed(2)}
                </Typography>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Box
          sx={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            bgcolor: "background.paper",
            borderTop: 1,
            borderColor: "divider",
            p: 2,
            zIndex: 1100,
          }}
        >
          <Container maxWidth="md">
            <Stack spacing={1}>
              <Stack
                direction="row"
                spacing={1}
              >
                <IconButton
                  onClick={handleCallStaff}
                  disabled={callingStaff}
                  color="warning"
                  sx={{
                    "&:disabled": { opacity: 0.5 },
                  }}
                  size="large"
                  title="Call Staff"
                >
                  <NotificationsActiveIcon fontSize="large" />
                </IconButton>
                <Button
                  onClick={handlePlaceOrder}
                  disabled={loading}
                  variant="contained"
                  fullWidth
                  size="large"
                  sx={{ py: 2 }}
                >
                  {loading ? (
                    <>
                      <CircularProgress
                        size={20}
                        color="inherit"
                        sx={{ mr: 1 }}
                      />
                      {t("placingOrder")}
                    </>
                  ) : (
                    t("placeOrder")
                  )}
                </Button>
              </Stack>
              <Typography
                variant="caption"
                textAlign="center"
                color="text.secondary"
              >
                {t("multipleOrdersNote")}
              </Typography>
            </Stack>
          </Container>
        </Box>
      </Container>

      <CustomerNameModal
        isOpen={showNameModal}
        currentName={customerName || ""}
        onSave={(name) => {
          setCustomerName(name);
          setShowNameModal(false);
        }}
        onClose={() => setShowNameModal(false)}
      />

      <Snackbar
        open={showStaffCalledMessage}
        autoHideDuration={5000}
        onClose={() => setShowStaffCalledMessage(false)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          severity="success"
          icon={<CheckCircleIcon />}
          sx={{ width: "100%" }}
        >
          <Stack>
            <Typography fontWeight="bold">Staff Notified!</Typography>
            <Typography variant="body2">
              Someone will be with you shortly
            </Typography>
          </Stack>
        </Alert>
      </Snackbar>
    </Box>
  );
}
