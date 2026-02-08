"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

export default function RestaurantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const restaurantId = params.id as string;

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({ name: "", slug: "" });
  const [isStripeKeyModalOpen, setIsStripeKeyModalOpen] = useState(false);
  const [stripePublishableKeyInput, setStripePublishableKeyInput] =
    useState("");
  const [stripeSecretKeyInput, setStripeSecretKeyInput] = useState("");
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [editingFee, setEditingFee] = useState<any>(null);
  const [feeFormData, setFeeFormData] = useState({
    title: "",
    amount: "",
    taxIds: [] as string[],
    isActive: true,
  });

  const { data: restaurant, isLoading } = useQuery({
    queryKey: ["restaurant-detail", restaurantId],
    queryFn: async () => {
      const response = await api.get(
        `/super-admin/restaurants/${restaurantId}`,
      );
      return response.data;
    },
  });

  const { data: users } = useQuery({
    queryKey: ["restaurant-users", restaurantId],
    queryFn: async () => {
      const response = await api.get("/super-admin/users");
      return response.data.filter((u: any) => u.restaurantId === restaurantId);
    },
  });

  const { data: fees, refetch: refetchFees } = useQuery({
    queryKey: ["restaurant-fees", restaurantId],
    queryFn: async () => {
      const response = await api.get(
        `/super-admin/restaurants/${restaurantId}/fees`,
      );
      return response.data;
    },
  });

  const { data: taxes } = useQuery({
    queryKey: ["restaurant-taxes", restaurantId],
    queryFn: async () => {
      const response = await api.get(
        `/super-admin/restaurants/${restaurantId}/taxes`,
      );
      return response.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { name?: string; slug?: string }) => {
      return await api.patch(`/super-admin/restaurants/${restaurantId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
      queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] });
      setIsEditModalOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await api.delete(`/super-admin/restaurants/${restaurantId}`);
    },
    onSuccess: () => {
      router.push("/super-admin/restaurants");
    },
  });

  const updateStripeKeyMutation = useMutation({
    mutationFn: async (data: {
      stripePublishableKey: string;
      stripeSecretKey: string;
    }) => {
      return await api.patch(
        `/super-admin/restaurants/${restaurantId}/stripe-key`,
        data,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
      setIsStripeKeyModalOpen(false);
      setStripePublishableKeyInput("");
      setStripeSecretKeyInput("");
    },
  });

  const removeStripeKeyMutation = useMutation({
    mutationFn: async () => {
      return await api.delete(
        `/super-admin/restaurants/${restaurantId}/stripe-key`,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
    },
  });

  const updateTipSettingsMutation = useMutation({
    mutationFn: async (tipsEnabled: boolean) => {
      return await api.patch(
        `/super-admin/restaurants/${restaurantId}/settings/tips`,
        { tipsEnabled },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
    },
  });

  const createFeeMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post(
        `/super-admin/restaurants/${restaurantId}/fees`,
        data,
      );
    },
    onSuccess: () => {
      refetchFees();
      setIsFeeModalOpen(false);
      setFeeFormData({ title: "", amount: "", taxIds: [], isActive: true });
    },
  });

  const updateFeeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await api.patch(`/super-admin/fees/${id}`, data);
    },
    onSuccess: () => {
      refetchFees();
      setIsFeeModalOpen(false);
      setEditingFee(null);
      setFeeFormData({ title: "", amount: "", taxIds: [], isActive: true });
    },
  });

  const deleteFeeMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/super-admin/fees/${id}`);
    },
    onSuccess: () => {
      refetchFees();
    },
  });

  const handleEdit = () => {
    if (restaurant) {
      setEditFormData({ name: restaurant.name, slug: restaurant.slug });
      setIsEditModalOpen(true);
    }
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(editFormData);
  };

  const handleDelete = () => {
    if (
      confirm(
        `Are you sure you want to delete "${restaurant?.name}"? This will permanently delete all associated data including users, tables, menu items, and orders. This action cannot be undone.`,
      )
    ) {
      deleteMutation.mutate();
    }
  };

  const handleStripeKeyUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (stripePublishableKeyInput.trim() && stripeSecretKeyInput.trim()) {
      updateStripeKeyMutation.mutate({
        stripePublishableKey: stripePublishableKeyInput,
        stripeSecretKey: stripeSecretKeyInput,
      });
    }
  };

  const handleRemoveStripeKey = () => {
    if (
      confirm(
        "Are you sure you want to remove the Stripe keys? This will disable payment processing for this restaurant.",
      )
    ) {
      removeStripeKeyMutation.mutate();
    }
  };

  const handleAddFee = () => {
    setEditingFee(null);
    setFeeFormData({ title: "", amount: "", taxIds: [], isActive: true });
    setIsFeeModalOpen(true);
  };

  const handleEditFee = (fee: any) => {
    setEditingFee(fee);
    setFeeFormData({
      title: fee.title,
      amount: fee.amount.toString(),
      taxIds: fee.feeTaxes.map((ft: any) => ft.taxId),
      isActive: fee.isActive,
    });
    setIsFeeModalOpen(true);
  };

  const handleSaveFee = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: feeFormData.title,
      amount: parseFloat(feeFormData.amount),
      taxIds: feeFormData.taxIds,
      isActive: feeFormData.isActive,
    };

    if (editingFee) {
      updateFeeMutation.mutate({ id: editingFee.id, data: payload });
    } else {
      createFeeMutation.mutate(payload);
    }
  };

  const handleDeleteFee = (feeId: string) => {
    if (confirm("Are you sure you want to delete this fee?")) {
      deleteFeeMutation.mutate(feeId);
    }
  };

  const toggleTax = (taxId: string) => {
    setFeeFormData((prev) => ({
      ...prev,
      taxIds: prev.taxIds.includes(taxId)
        ? prev.taxIds.filter((id) => id !== taxId)
        : [...prev.taxIds, taxId],
    }));
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
        <div className="text-center text-red-600">Restaurant not found</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <Link
          href="/super-admin/restaurants"
          className="text-purple-600 hover:text-purple-700 mb-4 inline-flex items-center text-sm"
        >
          <svg
            className="w-4 h-4 mr-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Restaurants
        </Link>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mt-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">
              {restaurant.name}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              URL: /r/{restaurant.slug}
            </p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={handleEdit}
              className="flex-1 sm:flex-none px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 active:bg-gray-300 text-sm"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="flex-1 sm:flex-none px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 active:bg-red-200 text-sm"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-2xl sm:text-3xl font-bold text-purple-600">
            {restaurant._count.users}
          </div>
          <div className="text-xs sm:text-sm text-gray-600 mt-1">Users</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-2xl sm:text-3xl font-bold text-blue-600">
            {restaurant._count.tables}
          </div>
          <div className="text-xs sm:text-sm text-gray-600 mt-1">Tables</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-2xl sm:text-3xl font-bold text-green-600">
            {restaurant._count.menuItems}
          </div>
          <div className="text-xs sm:text-sm text-gray-600 mt-1">
            Menu Items
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-2xl sm:text-3xl font-bold text-orange-600">
            {restaurant._count.orders}
          </div>
          <div className="text-xs sm:text-sm text-gray-600 mt-1">Orders</div>
        </div>
      </div>

      {/* Users Section */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 sm:p-6 border-b">
          <div className="flex justify-between items-center">
            <h2 className="text-lg sm:text-xl font-bold">Users</h2>
            <Link
              href="/super-admin/users"
              className="text-sm text-purple-600 hover:text-purple-700"
            >
              Manage All Users →
            </Link>
          </div>
        </div>
        <div className="p-4 sm:p-6">
          {users && users.length > 0 ? (
            <div className="space-y-3">
              {users.map((user: any) => (
                <div
                  key={user.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-lg gap-2"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-sm sm:text-base">
                      {user.name}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">
                      {user.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                      {user.role}
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        user.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm text-center py-4">
              No users for this restaurant yet
            </p>
          )}
        </div>
      </div>

      {/* Stripe Configuration Section */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 sm:p-6 border-b">
          <h2 className="text-lg sm:text-xl font-bold">Stripe Configuration</h2>
        </div>
        <div className="p-4 sm:p-6">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1">
                <div className="font-medium mb-1">Stripe Keys</div>
                <div className="text-sm text-gray-600">
                  {restaurant.hasStripeKeys ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                          ✓ Configured
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 w-24">
                            Publishable:
                          </span>
                          <span className="font-mono text-xs">
                            {restaurant.publishableKeyMasked}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 w-24">
                            Secret:
                          </span>
                          <span className="font-mono text-xs">
                            {restaurant.secretKeyMasked}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-medium">
                      Not configured
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsStripeKeyModalOpen(true)}
                  className="flex-1 sm:flex-none px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 active:bg-purple-800 text-sm"
                >
                  {restaurant.hasStripeKeys ? "Update Keys" : "Add Keys"}
                </button>
                {restaurant.hasStripeKeys && (
                  <button
                    onClick={handleRemoveStripeKey}
                    className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 active:bg-red-200 text-sm"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
              <p className="font-medium mb-1">⚠️ Security Notice:</p>
              <p>
                The Stripe keys are encrypted and stored securely. Only super
                admins and restaurant admins can manage these keys.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tip Settings Section */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 sm:p-6 border-b">
          <h2 className="text-lg sm:text-xl font-bold">Tip Settings</h2>
        </div>
        <div className="p-4 sm:p-6">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={restaurant.tipsEnabled ?? true}
              onChange={(e) =>
                updateTipSettingsMutation.mutate(e.target.checked)
              }
              className="w-5 h-5 rounded"
            />
            <div>
              <div className="font-medium">Enable Tips</div>
              <div className="text-sm text-gray-600">
                Allow customers to add tips when paying for their orders
              </div>
            </div>
          </label>
        </div>
      </div>

      {/* Fees Section */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 sm:p-6 border-b">
          <div className="flex justify-between items-center">
            <h2 className="text-lg sm:text-xl font-bold">Fees</h2>
            <button
              onClick={handleAddFee}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm"
            >
              Add Fee
            </button>
          </div>
        </div>
        <div className="p-4 sm:p-6">
          {fees && fees.length > 0 ? (
            <div className="space-y-3">
              {fees.map((fee: any) => (
                <div
                  key={fee.id}
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-gray-50 rounded-lg gap-3"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{fee.title}</span>
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          fee.isActive
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {fee.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Amount: ${Number(fee.amount).toFixed(2)}
                    </div>
                    {fee.feeTaxes && fee.feeTaxes.length > 0 ? (
                      <div className="text-xs text-gray-500 mt-1">
                        Taxes:{" "}
                        {fee.feeTaxes
                          .map((ft: any) => `${ft.tax.name} (${ft.tax.rate}%)`)
                          .join(", ")}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-400 mt-1">
                        No taxes assigned
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditFee(fee)}
                      className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteFee(fee.id)}
                      className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 text-sm">
              No fees configured yet
            </div>
          )}
        </div>
      </div>

      {/* Restaurant Details */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 sm:p-6 border-b">
          <h2 className="text-lg sm:text-xl font-bold">Restaurant Details</h2>
        </div>
        <div className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-600 mb-1">Restaurant ID</div>
              <div className="font-mono text-xs sm:text-sm bg-gray-50 p-2 rounded">
                {restaurant.id}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">URL Slug</div>
              <div className="font-mono text-xs sm:text-sm bg-gray-50 p-2 rounded">
                {restaurant.slug}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">Created At</div>
              <div className="text-sm">
                {new Date(restaurant.createdAt).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">Updated At</div>
              <div className="text-sm">
                {new Date(restaurant.updatedAt).toLocaleString()}
              </div>
            </div>
          </div>

          {restaurant.stripeAccountId && (
            <div>
              <div className="text-sm text-gray-600 mb-1">
                Stripe Account ID
              </div>
              <div className="font-mono text-xs sm:text-sm bg-gray-50 p-2 rounded">
                {restaurant.stripeAccountId}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-2xl sm:rounded-lg max-w-md w-full p-4 sm:p-6">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">
              Edit Restaurant
            </h2>

            <form
              onSubmit={handleUpdate}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  Restaurant Name
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.name}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, name: e.target.value })
                  }
                  className="w-full px-3 py-2.5 sm:py-2 border rounded-lg text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.slug}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      slug: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                    })
                  }
                  className="w-full px-3 py-2.5 sm:py-2 border rounded-lg text-base"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Used in URLs (lowercase, no spaces)
                </p>
              </div>

              <div className="flex gap-2 sm:gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 px-4 py-3 sm:py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 active:bg-gray-100 text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="flex-1 px-4 py-3 sm:py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 active:bg-purple-800 disabled:opacity-50 text-sm sm:text-base"
                >
                  {updateMutation.isPending ? "Updating..." : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stripe Key Modal */}
      {isStripeKeyModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-2xl sm:rounded-lg max-w-md w-full p-4 sm:p-6 max-h-screen overflow-y-auto">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">
              {restaurant.hasStripeKeys ? "Update" : "Add"} Stripe Keys
            </h2>

            <form
              onSubmit={handleStripeKeyUpdate}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  Publishable Key
                </label>
                <input
                  type="text"
                  required
                  value={stripePublishableKeyInput}
                  onChange={(e) => setStripePublishableKeyInput(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 border rounded-lg text-base font-mono"
                  placeholder="pk_test_... or pk_live_..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter your Stripe publishable key (starts with pk_test_ or
                  pk_live_)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Secret Key
                </label>
                <input
                  type="password"
                  required
                  value={stripeSecretKeyInput}
                  onChange={(e) => setStripeSecretKeyInput(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 border rounded-lg text-base font-mono"
                  placeholder="sk_test_... or sk_live_..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter your Stripe secret key (starts with sk_test_ or
                  sk_live_)
                </p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-xs text-yellow-800">
                  <strong>Security:</strong> Both keys will be encrypted before
                  storage. Both keys must be from the same environment (test or
                  live). Only super admins and restaurant admins can update
                  these keys.
                </p>
              </div>

              <div className="flex gap-2 sm:gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsStripeKeyModalOpen(false);
                    setStripePublishableKeyInput("");
                    setStripeSecretKeyInput("");
                  }}
                  className="flex-1 px-4 py-3 sm:py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 active:bg-gray-100 text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateStripeKeyMutation.isPending}
                  className="flex-1 px-4 py-3 sm:py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 active:bg-purple-800 disabled:opacity-50 text-sm sm:text-base"
                >
                  {updateStripeKeyMutation.isPending
                    ? "Saving..."
                    : restaurant.hasStripeKey
                      ? "Update Key"
                      : "Add Key"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fee Modal */}
      {isFeeModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-2xl sm:rounded-lg max-w-md w-full p-4 sm:p-6 max-h-screen overflow-y-auto">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">
              {editingFee ? "Edit Fee" : "Add Fee"}
            </h2>

            <form
              onSubmit={handleSaveFee}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  Fee Title
                </label>
                <input
                  type="text"
                  required
                  value={feeFormData.title}
                  onChange={(e) =>
                    setFeeFormData({ ...feeFormData, title: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., Service Charge"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={feeFormData.amount}
                  onChange={(e) =>
                    setFeeFormData({ ...feeFormData, amount: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Select Taxes
                </label>
                <div className="space-y-2 max-h-40 overflow-y-auto border rounded-lg p-2">
                  {taxes && taxes.length > 0 ? (
                    taxes.map((tax: any) => (
                      <label
                        key={tax.id}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={feeFormData.taxIds.includes(tax.id)}
                          onChange={() => toggleTax(tax.id)}
                          className="rounded"
                        />
                        <span className="text-sm">
                          {tax.name} ({tax.rate}%)
                        </span>
                      </label>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No taxes available</p>
                  )}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={feeFormData.isActive}
                    onChange={(e) =>
                      setFeeFormData({
                        ...feeFormData,
                        isActive: e.target.checked,
                      })
                    }
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Active</span>
                </label>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsFeeModalOpen(false);
                    setEditingFee(null);
                    setFeeFormData({
                      title: "",
                      amount: "",
                      taxIds: [],
                      isActive: true,
                    });
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    createFeeMutation.isPending || updateFeeMutation.isPending
                  }
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                >
                  {createFeeMutation.isPending || updateFeeMutation.isPending
                    ? "Saving..."
                    : editingFee
                      ? "Update Fee"
                      : "Add Fee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
