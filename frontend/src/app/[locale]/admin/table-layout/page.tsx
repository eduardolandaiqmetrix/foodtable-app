"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Stack,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  ToggleButtonGroup,
  ToggleButton,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormLabel,
} from "@mui/material";
import GridOnIcon from "@mui/icons-material/GridOn";
import SaveIcon from "@mui/icons-material/Save";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import TableBarIcon from "@mui/icons-material/TableBar";
import DoorFrontIcon from "@mui/icons-material/DoorFront";
import WallIcon from "@mui/icons-material/Fence";

interface Table {
  id: string;
  tableNumber: string;
  gridX: number | null;
  gridY: number | null;
  qrToken: string;
}

type CellType = "EMPTY" | "TABLE" | "WALL" | "DOOR";

interface LayoutCell {
  id: string;
  gridX: number;
  gridY: number;
  cellType: CellType;
  tableId: string | null;
  orientation: string | null;
  table?: Table;
}

interface GridCell {
  cellType: CellType;
  tableId: string | null;
  tableNumber: string | null;
  orientation: string | null;
}

export default function TableLayoutPage() {
  const queryClient = useQueryClient();
  const [gridWidth, setGridWidth] = useState(10);
  const [gridHeight, setGridHeight] = useState(8);
  const [grid, setGrid] = useState<GridCell[][]>([]);
  const [selectedCell, setSelectedCell] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [cellTypeSelection, setCellTypeSelection] = useState<CellType>("TABLE");
  const [selectedTableId, setSelectedTableId] = useState("");
  const [selectedOrientation, setSelectedOrientation] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Fetch restaurant settings
  const { data: restaurant } = useQuery({
    queryKey: ["restaurant-settings"],
    queryFn: async () => {
      const response = await api.get("/admin/restaurant");
      return response.data;
    },
  });

  // Fetch all tables
  const { data: tables } = useQuery({
    queryKey: ["admin-tables"],
    queryFn: async () => {
      const response = await api.get("/admin/tables");
      return response.data;
    },
  });

  // Fetch layout cells
  const { data: layoutCells } = useQuery({
    queryKey: ["layout-cells"],
    queryFn: async () => {
      const response = await api.get("/admin/layout-cells");
      return response.data as LayoutCell[];
    },
  });

  // Initialize grid when restaurant data loads
  useEffect(() => {
    if (restaurant) {
      setGridWidth(restaurant.layoutGridWidth || 10);
      setGridHeight(restaurant.layoutGridHeight || 8);
    }
  }, [restaurant]);

  // Build grid from layout cells data
  useEffect(() => {
    const newGrid: GridCell[][] = Array(gridHeight)
      .fill(null)
      .map(() =>
        Array(gridWidth)
          .fill(null)
          .map(() => ({
            cellType: "EMPTY" as CellType,
            tableId: null,
            tableNumber: null,
            orientation: null,
          })),
      );

    if (layoutCells) {
      layoutCells.forEach((cell: LayoutCell) => {
        if (cell.gridY < gridHeight && cell.gridX < gridWidth) {
          newGrid[cell.gridY][cell.gridX] = {
            cellType: cell.cellType,
            tableId: cell.tableId,
            tableNumber: cell.table?.tableNumber || null,
            orientation: cell.orientation,
          };
        }
      });
    }

    setGrid(newGrid);
  }, [layoutCells, gridWidth, gridHeight]);

  // Save grid dimensions
  const updateGridSizeMutation = useMutation({
    mutationFn: async (data: { width: number; height: number }) => {
      return api.patch("/admin/restaurant/layout", {
        layoutGridWidth: data.width,
        layoutGridHeight: data.height,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-settings"] });
      setShowSuccess(true);
    },
    onError: () => {
      setErrorMessage("Failed to update grid size");
      setShowError(true);
    },
  });

  // Update table position
  const updateTablePositionMutation = useMutation({
    mutationFn: async (data: {
      tableId: string;
      gridX: number | null;
      gridY: number | null;
    }) => {
      return api.patch(`/admin/tables/${data.tableId}/position`, {
        gridX: data.gridX,
        gridY: data.gridY,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tables"] });
      queryClient.invalidateQueries({ queryKey: ["layout-cells"] });
      setShowSuccess(true);
    },
    onError: () => {
      setErrorMessage("Failed to update table position");
      setShowError(true);
    },
  });

  // Upsert layout cell (create or update)
  const upsertLayoutCellMutation = useMutation({
    mutationFn: async (data: {
      gridX: number;
      gridY: number;
      cellType: CellType;
      tableId?: string;
      orientation?: string;
    }) => {
      return api.post("/admin/layout-cells", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["layout-cells"] });
      queryClient.invalidateQueries({ queryKey: ["admin-tables"] });
      setShowSuccess(true);
    },
    onError: () => {
      setErrorMessage("Failed to update cell");
      setShowError(true);
    },
  });

  // Delete layout cell
  const deleteLayoutCellMutation = useMutation({
    mutationFn: async (data: { gridX: number; gridY: number }) => {
      return api.delete(`/admin/layout-cells/${data.gridX}/${data.gridY}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["layout-cells"] });
      queryClient.invalidateQueries({ queryKey: ["admin-tables"] });
      setShowSuccess(true);
    },
    onError: () => {
      setErrorMessage("Failed to delete cell");
      setShowError(true);
    },
  });

  const handleCellClick = (x: number, y: number) => {
    const cell = grid[y]?.[x];

    // If cell is not empty, remove it
    if (cell?.cellType !== "EMPTY") {
      handleRemoveCell(x, y);
      return;
    }

    // Otherwise, open dialog to assign
    setSelectedCell({ x, y });
    setSelectedTableId("");
    setSelectedOrientation("");
    setCellTypeSelection("TABLE");
    setAssignDialogOpen(true);
  };

  const handleSaveCell = () => {
    if (!selectedCell) return;

    if (cellTypeSelection === "TABLE") {
      if (!selectedTableId) {
        // Remove cell
        deleteLayoutCellMutation.mutate({
          gridX: selectedCell.x,
          gridY: selectedCell.y,
        });
      } else {
        // Assign table
        upsertLayoutCellMutation.mutate({
          gridX: selectedCell.x,
          gridY: selectedCell.y,
          cellType: "TABLE",
          tableId: selectedTableId,
        });
      }
    } else if (cellTypeSelection === "WALL" || cellTypeSelection === "DOOR") {
      if (!selectedOrientation) {
        setErrorMessage("Please select an orientation");
        setShowError(true);
        return;
      }
      upsertLayoutCellMutation.mutate({
        gridX: selectedCell.x,
        gridY: selectedCell.y,
        cellType: cellTypeSelection,
        orientation: selectedOrientation,
      });
    }

    setAssignDialogOpen(false);
    setSelectedCell(null);
  };

  const handleRemoveCell = (x: number, y: number) => {
    deleteLayoutCellMutation.mutate({ gridX: x, gridY: y });
  };

  const handleSaveGridSize = () => {
    updateGridSizeMutation.mutate({ width: gridWidth, height: gridHeight });
  };

  // Get unassigned tables
  const unassignedTables =
    tables?.filter((t: Table) => {
      // Check if table is assigned to any layout cell
      const isAssigned = layoutCells?.some(
        (cell: LayoutCell) => cell.tableId === t.id,
      );
      return !isAssigned;
    }) || [];

  // Check if cell has active orders
  const hasActiveOrders = (tableId: string | null) => {
    if (!tableId) return false;
    const table = tables?.find((t: Table) => t.id === tableId);
    return false; // Would need to fetch order data
  };

  // Render wall cell
  const renderWallCell = (orientation: string | null) => {
    const wallStyles = {
      horizontal: {
        height: "25%",
        width: "100%",
        bgcolor: "grey.700",
      },
      vertical: {
        width: "25%",
        height: "100%",
        bgcolor: "grey.700",
      },
      "corner-tl": {
        width: "100%",
        height: "100%",
        bgcolor: "grey.700",
        borderRadius: "0 0 100% 0",
      },
      "corner-tr": {
        width: "100%",
        height: "100%",
        bgcolor: "grey.700",
        borderRadius: "0 0 0 100%",
      },
      "corner-bl": {
        width: "100%",
        height: "100%",
        bgcolor: "grey.700",
        borderRadius: "0 100% 0 0",
      },
      "corner-br": {
        width: "100%",
        height: "100%",
        bgcolor: "grey.700",
        borderRadius: "100% 0 0 0",
      },
    };

    const style =
      wallStyles[orientation as keyof typeof wallStyles] ||
      wallStyles.horizontal;

    return (
      <>
        <Box sx={style} />
        <Typography
          variant="caption"
          fontWeight="bold"
          sx={{
            mt: 0.5,
            fontSize: { xs: "0.5rem", sm: "0.6rem", md: "0.65rem" },
            position: "absolute",
            bottom: 2,
          }}
        >
          Wall
        </Typography>
      </>
    );
  };

  // Render door cell
  const renderDoorCell = (orientation: string | null) => {
    return (
      <>
        <DoorFrontIcon
          sx={{
            fontSize: { xs: 20, sm: 26, md: 32 },
            color: "#795548",
            transform:
              orientation === "vertical" ? "rotate(90deg)" : "rotate(0deg)",
          }}
        />
        <Typography
          variant="caption"
          fontWeight="bold"
          sx={{
            mt: { xs: 0.25, sm: 0.5 },
            fontSize: { xs: "0.5rem", sm: "0.6rem", md: "0.65rem" },
          }}
        >
          Door
        </Typography>
      </>
    );
  };

  return (
    <Container
      maxWidth="xl"
      sx={{ py: { xs: 1, sm: 2, md: 3 }, px: { xs: 1, sm: 2, md: 3 } }}
    >
      <Stack spacing={{ xs: 2, sm: 3 }}>
        {/* Header */}
        <Box>
          <Typography
            variant="h5"
            fontWeight="bold"
            gutterBottom
            sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem", md: "2rem" } }}
          >
            <GridOnIcon
              sx={{
                mr: 1,
                verticalAlign: "middle",
                fontSize: { xs: "1.25rem", sm: "1.5rem" },
              }}
            />
            Table Layout Manager
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
          >
            Organize your restaurant tables in a visual grid layout
          </Typography>
        </Box>

        {/* Grid Size Controls */}
        <Card>
          <CardContent>
            <Typography
              variant="h6"
              gutterBottom
            >
              Grid Dimensions
            </Typography>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              alignItems={{ xs: "stretch", sm: "center" }}
            >
              <TextField
                label="Width (columns)"
                type="number"
                value={gridWidth}
                onChange={(e) =>
                  setGridWidth(
                    Math.max(1, Math.min(20, parseInt(e.target.value) || 10)),
                  )
                }
                InputProps={{ inputProps: { min: 1, max: 20 } }}
                size="small"
                sx={{ width: { xs: "100%", sm: 150 } }}
              />
              <TextField
                label="Height (rows)"
                type="number"
                value={gridHeight}
                onChange={(e) =>
                  setGridHeight(
                    Math.max(1, Math.min(20, parseInt(e.target.value) || 8)),
                  )
                }
                InputProps={{ inputProps: { min: 1, max: 20 } }}
                size="small"
                sx={{ width: { xs: "100%", sm: 150 } }}
              />
              <Button
                variant="contained"
                startIcon={<SaveIcon />}
                onClick={handleSaveGridSize}
                disabled={updateGridSizeMutation.isPending}
                sx={{ width: { xs: "100%", sm: "auto" } }}
              >
                Save Grid Size
              </Button>
            </Stack>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mt: 1, display: "block" }}
            >
              Maximum grid size: 20x20. Click "Save Grid Size" after changing
              dimensions.
            </Typography>
          </CardContent>
        </Card>

        {/* Unassigned Tables */}
        {unassignedTables.length > 0 && (
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                gutterBottom
              >
                Unassigned Tables ({unassignedTables.length})
              </Typography>
              <Stack
                direction="row"
                spacing={1}
                flexWrap="wrap"
                useFlexGap
              >
                {unassignedTables.map((table: Table) => (
                  <Chip
                    key={table.id}
                    label={`Table ${table.tableNumber}`}
                    color="warning"
                    icon={<TableBarIcon />}
                  />
                ))}
              </Stack>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ mt: 1, display: "block" }}
              >
                Click on a grid cell to assign these tables
              </Typography>
            </CardContent>
          </Card>
        )}

        {/* Grid Layout */}
        <Card>
          <CardContent>
            <Typography
              variant="h6"
              gutterBottom
            >
              Restaurant Layout
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              gutterBottom
              display="block"
            >
              Click an empty cell to add a table, wall, or door. Click an
              assigned cell to remove it.
            </Typography>

            <Box
              sx={{
                mt: 2,
                overflowX: "auto",
                overflowY: "auto",
                maxWidth: "100%",
                pb: 2,
                WebkitOverflowScrolling: "touch",
              }}
            >
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${gridWidth}, minmax(0, 1fr))`,
                  gap: { xs: 0.5, sm: 0.75, md: 1 },
                  p: { xs: 1, sm: 1.5, md: 2 },
                  bgcolor: "grey.50",
                  borderRadius: 2,
                  border: "2px dashed",
                  borderColor: "grey.300",
                  width: "100%",
                  maxWidth: {
                    xs: "100vw - 32px",
                    sm: "100vw - 64px",
                    md: "100%",
                  },
                }}
              >
                {grid.map((row, y) =>
                  row.map((cell, x) => {
                    const getBorderColor = () => {
                      if (cell.cellType === "TABLE") return "primary.main";
                      if (cell.cellType === "WALL") return "grey.700";
                      if (cell.cellType === "DOOR") return "#795548";
                      return "grey.300";
                    };

                    const getBgColor = () => {
                      if (cell.cellType === "TABLE") {
                        return hasActiveOrders(cell.tableId)
                          ? "success.light"
                          : "primary.light";
                      }
                      if (cell.cellType === "WALL") return "grey.200";
                      if (cell.cellType === "DOOR") return "#BCAAA4";
                      return "white";
                    };

                    return (
                      <Box
                        key={`${x}-${y}`}
                        onClick={() => handleCellClick(x, y)}
                        sx={{
                          aspectRatio: "1",
                          minWidth: { xs: "40px", sm: "50px", md: "60px" },
                          minHeight: { xs: "40px", sm: "50px", md: "60px" },
                          border: 2,
                          borderColor: getBorderColor(),
                          borderRadius: 2,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          bgcolor: getBgColor(),
                          transition: "all 0.2s",
                          position: "relative",
                          "&:hover": {
                            borderColor:
                              cell.cellType === "EMPTY"
                                ? "primary.main"
                                : getBorderColor(),
                            transform: "scale(1.05)",
                            boxShadow: 2,
                          },
                        }}
                      >
                        {cell.cellType === "TABLE" && cell.tableId ? (
                          <>
                            <TableBarIcon
                              sx={{
                                fontSize: { xs: 20, sm: 26, md: 32 },
                                color: hasActiveOrders(cell.tableId)
                                  ? "success.dark"
                                  : "primary.dark",
                              }}
                            />
                            <Typography
                              variant="caption"
                              fontWeight="bold"
                              sx={{
                                mt: { xs: 0.25, sm: 0.5 },
                                fontSize: {
                                  xs: "0.6rem",
                                  sm: "0.7rem",
                                  md: "0.75rem",
                                },
                                lineHeight: 1.2,
                              }}
                            >
                              Table {cell.tableNumber}
                            </Typography>
                          </>
                        ) : cell.cellType === "WALL" ? (
                          <>{renderWallCell(cell.orientation)}</>
                        ) : cell.cellType === "DOOR" ? (
                          <>{renderDoorCell(cell.orientation)}</>
                        ) : (
                          <>
                            <AddIcon
                              sx={{
                                fontSize: { xs: 20, sm: 26, md: 32 },
                                color: "grey.400",
                              }}
                            />
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{
                                fontSize: {
                                  xs: "0.6rem",
                                  sm: "0.7rem",
                                  md: "0.75rem",
                                },
                                lineHeight: 1.2,
                              }}
                            >
                              Empty
                            </Typography>
                          </>
                        )}
                      </Box>
                    );
                  }),
                )}
              </Box>
            </Box>

            {/* Legend */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 1.5, sm: 3 }}
              sx={{ mt: 3 }}
              flexWrap="wrap"
              useFlexGap
            >
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: "primary.light",
                    border: 2,
                    borderColor: "primary.main",
                    borderRadius: 1,
                  }}
                />
                <Typography variant="caption">Table (No orders)</Typography>
              </Stack>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: "success.light",
                    border: 2,
                    borderColor: "primary.main",
                    borderRadius: 1,
                  }}
                />
                <Typography variant="caption">Table (Active orders)</Typography>
              </Stack>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: "grey.200",
                    border: 2,
                    borderColor: "grey.700",
                    borderRadius: 1,
                  }}
                />
                <Typography variant="caption">Wall</Typography>
              </Stack>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: "#BCAAA4",
                    border: 2,
                    borderColor: "#795548",
                    borderRadius: 1,
                  }}
                />
                <Typography variant="caption">Door</Typography>
              </Stack>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: "white",
                    border: 2,
                    borderColor: "grey.300",
                    borderRadius: 1,
                  }}
                />
                <Typography variant="caption">Empty space</Typography>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      {/* Assign Cell Dialog */}
      <Dialog
        open={assignDialogOpen}
        onClose={() => setAssignDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Configure Cell</DialogTitle>
        <DialogContent>
          {selectedCell && (
            <Typography
              variant="body2"
              color="text.secondary"
              gutterBottom
            >
              Position: Row {selectedCell.y + 1}, Column {selectedCell.x + 1}
            </Typography>
          )}

          <Box sx={{ mt: 2 }}>
            <Typography
              variant="subtitle2"
              gutterBottom
            >
              Cell Type
            </Typography>
            <ToggleButtonGroup
              value={cellTypeSelection}
              exclusive
              onChange={(e, value) => {
                if (value !== null) {
                  setCellTypeSelection(value);
                  setSelectedTableId("");
                  setSelectedOrientation("");
                }
              }}
              fullWidth
              sx={{ mb: 3 }}
            >
              <ToggleButton value="TABLE">
                <TableBarIcon sx={{ mr: 1 }} />
                Table
              </ToggleButton>
              <ToggleButton value="WALL">
                <WallIcon sx={{ mr: 1 }} />
                Wall
              </ToggleButton>
              <ToggleButton value="DOOR">
                <DoorFrontIcon sx={{ mr: 1 }} />
                Door
              </ToggleButton>
            </ToggleButtonGroup>

            {cellTypeSelection === "TABLE" && (
              <Box>
                <Typography
                  variant="subtitle2"
                  gutterBottom
                >
                  Select Table
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  flexWrap="wrap"
                  useFlexGap
                >
                  {tables?.map((table: Table) => {
                    const isAssigned = layoutCells?.some(
                      (cell: LayoutCell) => cell.tableId === table.id,
                    );
                    const isSelected = selectedTableId === table.id;

                    return (
                      <Box
                        key={table.id}
                        onClick={() => setSelectedTableId(table.id)}
                        sx={{
                          width: 80,
                          height: 80,
                          border: 2,
                          borderColor: isSelected
                            ? "primary.main"
                            : isAssigned
                              ? "warning.main"
                              : "grey.300",
                          borderRadius: 2,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          bgcolor: isSelected
                            ? "primary.light"
                            : isAssigned
                              ? "warning.light"
                              : "white",
                          transition: "all 0.2s",
                          "&:hover": {
                            borderColor: "primary.main",
                            transform: "scale(1.05)",
                            boxShadow: 2,
                          },
                        }}
                      >
                        <TableBarIcon
                          sx={{
                            fontSize: 32,
                            color: isSelected
                              ? "primary.dark"
                              : isAssigned
                                ? "warning.dark"
                                : "grey.600",
                          }}
                        />
                        <Typography
                          variant="caption"
                          fontWeight="bold"
                          sx={{ mt: 0.5, fontSize: "0.75rem" }}
                        >
                          Table {table.tableNumber}
                        </Typography>
                        {isAssigned && (
                          <Typography
                            variant="caption"
                            sx={{ fontSize: "0.6rem", color: "warning.dark" }}
                          >
                            Assigned
                          </Typography>
                        )}
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
            )}

            {cellTypeSelection === "WALL" && (
              <Box>
                <Typography
                  variant="subtitle2"
                  gutterBottom
                >
                  Wall Orientation
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    { value: "horizontal", label: "Horizontal" },
                    { value: "vertical", label: "Vertical" },
                    { value: "corner-tl", label: "Corner (Top-Left)" },
                    { value: "corner-tr", label: "Corner (Top-Right)" },
                    { value: "corner-bl", label: "Corner (Bottom-Left)" },
                    { value: "corner-br", label: "Corner (Bottom-Right)" },
                  ].map((option) => (
                    <Box
                      key={option.value}
                      onClick={() => setSelectedOrientation(option.value)}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        p: 1.5,
                        border: 2,
                        borderColor:
                          selectedOrientation === option.value
                            ? "primary.main"
                            : "grey.300",
                        borderRadius: 2,
                        cursor: "pointer",
                        bgcolor:
                          selectedOrientation === option.value
                            ? "primary.light"
                            : "white",
                        transition: "all 0.2s",
                        "&:hover": {
                          borderColor: "primary.main",
                          boxShadow: 1,
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 60,
                          height: 60,
                          border: 1,
                          borderColor: "grey.300",
                          borderRadius: 1,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: "grey.100",
                          flexShrink: 0,
                        }}
                      >
                        {option.value === "horizontal" && (
                          <Box
                            sx={{
                              height: "25%",
                              width: "100%",
                              bgcolor: "grey.700",
                            }}
                          />
                        )}
                        {option.value === "vertical" && (
                          <Box
                            sx={{
                              width: "25%",
                              height: "100%",
                              bgcolor: "grey.700",
                            }}
                          />
                        )}
                        {option.value === "corner-tl" && (
                          <Box
                            sx={{
                              width: "100%",
                              height: "100%",
                              bgcolor: "grey.700",
                              borderRadius: "0 0 100% 0",
                            }}
                          />
                        )}
                        {option.value === "corner-tr" && (
                          <Box
                            sx={{
                              width: "100%",
                              height: "100%",
                              bgcolor: "grey.700",
                              borderRadius: "0 0 0 100%",
                            }}
                          />
                        )}
                        {option.value === "corner-bl" && (
                          <Box
                            sx={{
                              width: "100%",
                              height: "100%",
                              bgcolor: "grey.700",
                              borderRadius: "0 100% 0 0",
                            }}
                          />
                        )}
                        {option.value === "corner-br" && (
                          <Box
                            sx={{
                              width: "100%",
                              height: "100%",
                              bgcolor: "grey.700",
                              borderRadius: "100% 0 0 0",
                            }}
                          />
                        )}
                      </Box>
                      <Box>
                        <Typography
                          variant="body2"
                          fontWeight="medium"
                        >
                          {option.label}
                        </Typography>
                      </Box>
                      <Radio
                        checked={selectedOrientation === option.value}
                        sx={{ ml: "auto" }}
                      />
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}

            {cellTypeSelection === "DOOR" && (
              <Box>
                <Typography
                  variant="subtitle2"
                  gutterBottom
                >
                  Door Orientation
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    { value: "horizontal", label: "Horizontal" },
                    { value: "vertical", label: "Vertical" },
                  ].map((option) => (
                    <Box
                      key={option.value}
                      onClick={() => setSelectedOrientation(option.value)}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        p: 1.5,
                        border: 2,
                        borderColor:
                          selectedOrientation === option.value
                            ? "primary.main"
                            : "grey.300",
                        borderRadius: 2,
                        cursor: "pointer",
                        bgcolor:
                          selectedOrientation === option.value
                            ? "primary.light"
                            : "white",
                        transition: "all 0.2s",
                        "&:hover": {
                          borderColor: "primary.main",
                          boxShadow: 1,
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 60,
                          height: 60,
                          border: 1,
                          borderColor: "grey.300",
                          borderRadius: 1,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: "#BCAAA4",
                          flexShrink: 0,
                        }}
                      >
                        <DoorFrontIcon
                          sx={{
                            fontSize: 40,
                            color: "#795548",
                            transform:
                              option.value === "vertical"
                                ? "rotate(90deg)"
                                : "rotate(0deg)",
                          }}
                        />
                      </Box>
                      <Box>
                        <Typography
                          variant="body2"
                          fontWeight="medium"
                        >
                          {option.label}
                        </Typography>
                      </Box>
                      <Radio
                        checked={selectedOrientation === option.value}
                        sx={{ ml: "auto" }}
                      />
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveCell}
            disabled={
              cellTypeSelection === "TABLE" ? false : !selectedOrientation
            }
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success Snackbar */}
      <Snackbar
        open={showSuccess}
        autoHideDuration={3000}
        onClose={() => setShowSuccess(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity="success"
          onClose={() => setShowSuccess(false)}
        >
          Layout updated successfully!
        </Alert>
      </Snackbar>

      {/* Error Snackbar */}
      <Snackbar
        open={showError}
        autoHideDuration={5000}
        onClose={() => setShowError(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity="error"
          onClose={() => setShowError(false)}
        >
          {errorMessage}
        </Alert>
      </Snackbar>
    </Container>
  );
}
