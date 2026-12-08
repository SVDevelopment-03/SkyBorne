"use client";

import React, { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Edit, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { DataTable } from "@/components/ui/CommonTable";
import CommonBreadcrump from "@/components/ui/CommonBreadcrump";
import MainListHeading from "@/components/ui/MainListHeading";
import { Button } from "@/components/ui/button";
import { Input2 } from "@/components/ui/input";
import { SearchIcon } from "@/icons/helpIcon";
import { useDebounce } from "@/hooks/useDebounce";
import CustomPagination from "@/components/ui/CustromPagination";
import { useGetPlanProductsQuery, IPlanProduct } from "@/store/api/planProductApi";
import {
  IAdminPlan,
  useGetAdminPlansQuery,
  useSyncPlanStripeMutation,
  useUpdatePlanStatusMutation,
} from "@/store/api/planApi";
import API from "@/lib/axios";

type PlanTab = "website" | "apple";

type ErrorLike = {
  data?: { message?: string };
  response?: { data?: { message?: string } };
  message?: string;
};

const getErrorMessage = (err: unknown, fallback: string): string => {
  const e = (err || {}) as ErrorLike;
  return e.data?.message || e.response?.data?.message || e.message || fallback;
};

/* ------------------------------------------------------------------ */
/* Website plans (the `plans` collection: website, signup, checkout)  */
/* ------------------------------------------------------------------ */

const WebsitePlans = () => {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;
  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading, isFetching } = useGetAdminPlansQuery({
    search: debouncedSearch,
    page,
    limit,
  });
  const [updatePlanStatus, { isLoading: isUpdatingStatus }] =
    useUpdatePlanStatusMutation();

  const [syncPlanStripe, { isLoading: isSyncingStripe }] =
    useSyncPlanStripeMutation();

  const plans = data?.data?.plans || [];

  const handleStripeSync = async (plan: IAdminPlan) => {
    try {
      const resp = await syncPlanStripe(plan._id).unwrap();
      toast.success(resp?.message || "Plan linked to Stripe");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Linking to Stripe failed"));
    }
  };
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const handleToggleStatus = async (plan: IAdminPlan) => {
    const nextStatus = !plan.isActive;
    const confirmed = window.confirm(
      nextStatus
        ? `Activate "${plan.name}"? It will be shown on the website and can be purchased.`
        : `Deactivate "${plan.name}"? It will be hidden from the website, signup and upgrade screens. Existing subscribers are not affected.`,
    );
    if (!confirmed) return;

    try {
      await updatePlanStatus({ planId: plan._id, isActive: nextStatus }).unwrap();
      toast.success(`Plan ${nextStatus ? "activated" : "deactivated"} successfully`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update status"));
    }
  };

  const columns: ColumnDef<IAdminPlan>[] = [
    {
      accessorKey: "name",
      header: "Plan Name",
      cell: ({ row }) => (
        <span className="font-medium text-[#000000]">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "price",
      header: "Monthly Price",
      cell: ({ row }) => <span>${Number(row.original.price || 0)}</span>,
    },
    {
      accessorKey: "classCountPerMonth",
      header: "Classes / Month",
      cell: ({ row }) => {
        const counts = (row.original.serviceClassCounts || []).filter(
          (entry) => Number(entry.classCountPerMonth || 0) > 0,
        );
        return (
          <span>
            {counts.length > 0
              ? counts.map((c) => `${c.classCountPerMonth} ${c.service}`).join(" + ")
              : Number(row.original.classCountPerMonth || 0)}
          </span>
        );
      },
    },
    {
      id: "stripe",
      header: "Stripe",
      cell: ({ row }) => {
        const { stripeProductId, stripeSyncError } = row.original;
        if (stripeProductId && !stripeSyncError) {
          return (
            <span className="text-green-700 text-sm" title={stripeProductId}>
              Linked
            </span>
          );
        }
        return (
          <div className="flex flex-col items-start gap-1">
            <span
              className="text-amber-700 text-sm"
              title={stripeSyncError || "Not linked to a Stripe product yet"}
            >
              {stripeSyncError ? "Sync failed" : "Not linked"}
            </span>
            <button
              type="button"
              disabled={isSyncingStripe}
              onClick={() => handleStripeSync(row.original)}
              className="text-xs underline text-[#B95E82] disabled:opacity-50"
            >
              {stripeSyncError ? "Retry" : "Link to Stripe"}
            </button>
          </div>
        );
      },
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.original.isActive !== false;
        return (
          <button
            type="button"
            disabled={isUpdatingStatus}
            onClick={() => handleToggleStatus(row.original)}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              isActive
                ? "bg-green-100 text-green-800 hover:bg-green-200"
                : "bg-gray-100 text-gray-800 hover:bg-gray-200"
            }`}
          >
            {isActive ? "Active" : "Inactive"}
          </button>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          variant="theme"
          size="sm"
          onClick={() => router.push(`/edit-plan/${row.original._id}`)}
          className="rounded-lg"
        >
          <Edit className="w-4 h-4" />
        </Button>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-col items-start md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 w-full md:max-w-md">
          <Input2
            placeholder="Search by plan name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            name="search"
            className="bg-[#F2F0ED80]! text-black border border-[#DCE5E0] shadow-[0px_1px_2px_0px_#0000000D] w-full h-11 rounded-[10px] pl-[41px] pt-1.5 text-base! placeholder:text-[#929292]!"
          />
          <SearchIcon />
        </div>
        <Button
          variant="themeRegular"
          className="rounded-[10px] py-3! w-full md:w-auto"
          onClick={() => router.push("/create-plan")}
        >
          Add Plan
        </Button>
      </div>

      <p className="text-sm text-[#717182]">
        These plans are shown on the website, signup and upgrade screens. Inactive
        plans are hidden from new members; existing subscribers keep their plan.
      </p>

      <div className="flex flex-col w-full">
        <DataTable
          columns={columns as ColumnDef<IAdminPlan, unknown>[]}
          data={plans}
          isLoadingData={isLoading || isFetching}
        />
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center pt-4">
          <CustomPagination
            totalPages={totalPages}
            currentPage={page}
            onPageChange={setPage}
            visiblePages={3}
          />
        </div>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Apple products (the `planproducts` collection: iPhone app IAP SKUs) */
/* Unchanged behaviour, moved to its own tab.                          */
/* ------------------------------------------------------------------ */

interface PlanProductRow extends IPlanProduct {
  isActive?: boolean;
  actions?: React.ReactNode;
}

const AppleProducts = () => {
  const router = useRouter();
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const { data, isLoading, refetch } = useGetPlanProductsQuery();
  const products = data?.data || [];

  const handleDelete = async (id: string, planKey: string) => {
    try {
      const resp = await API.delete(`/admin/plan-products/${id}`, {
        data: { planKey },
      });
      const json = resp?.data;
      if (json?.success) {
        toast.success(json.message || "Apple product deleted successfully");
        setDeleteConfirmId(null);
        refetch();
      } else {
        toast.error(json?.message || "Failed to delete Apple product");
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Delete request failed"));
    }
  };

  const handleToggleStatus = async (product: PlanProductRow) => {
    try {
      const newStatus = !(product.isActive !== false);
      const resp = await API.patch(`/admin/plan-products/${product._id}/status`, {
        isActive: newStatus,
      });
      const json = resp?.data;
      if (json?.success) {
        toast.success(`Apple product ${newStatus ? "activated" : "deactivated"} successfully`);
        refetch();
      } else {
        toast.error(json?.message || "Failed to update status");
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Status update failed"));
    }
  };

  const columns: ColumnDef<PlanProductRow>[] = [
    {
      accessorKey: "displayName",
      header: "Plan Name",
      cell: ({ row }) => (
        <span className="font-medium text-[#000000]">
          {row.original.displayName || row.original.planKey}
        </span>
      ),
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => <span>${Number(row.original.price || 0)}</span>,
    },
    {
      accessorKey: "billingType",
      header: "Billing",
      cell: ({ row }) => (
        <span className="capitalize">{row.original.billingType || "-"}</span>
      ),
    },
    {
      accessorKey: "appleProductIds",
      header: "Apple SKUs",
      cell: ({ row }) => <span>{(row.original.appleProductIds || []).length}</span>,
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.original.isActive !== false;
        return (
          <button
            type="button"
            onClick={() => handleToggleStatus(row.original)}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              isActive
                ? "bg-green-100 text-green-800 hover:bg-green-200"
                : "bg-gray-100 text-gray-800 hover:bg-gray-200"
            }`}
          >
            {isActive ? "Active" : "Inactive"}
          </button>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-2">
          <Button
            variant="theme"
            size="sm"
            onClick={() => router.push(`/edit-plan-product/${row.original._id}`)}
            className="rounded-lg"
          >
            <Edit className="w-4 h-4" />
          </Button>
          {deleteConfirmId === row.original._id ? (
            <div className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDelete(row.original._id, row.original.planKey)}
                className="rounded-lg"
              >
                Confirm
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteConfirmId(null)}
                className="rounded-lg"
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteConfirmId(row.original._id)}
              className="rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-col items-start md:flex-row md:items-center justify-between gap-4">
        <p className="text-sm text-[#717182]">
          In-app purchase products sold by the iPhone app. Each row maps a plan to its
          Apple product IDs.
        </p>
        <Button
          variant="themeRegular"
          className="rounded-[10px] py-3! w-full md:w-auto"
          onClick={() => router.push("/create-plan-product")}
        >
          Add Apple Product
        </Button>
      </div>

      <div className="flex flex-col w-full">
        <DataTable
          columns={columns as ColumnDef<PlanProductRow, unknown>[]}
          data={products as PlanProductRow[]}
          isLoadingData={isLoading}
        />
      </div>
    </>
  );
};

const PlanManagement = () => {
  const [tab, setTab] = useState<PlanTab>("website");

  const tabClass = (value: PlanTab) =>
    `px-4 py-2 rounded-[10px] text-sm font-medium transition-colors ${
      tab === value
        ? "bg-[#B95E82] text-white"
        : "bg-[#F2F0ED80] text-[#494949] hover:bg-[#F2F0ED]"
    }`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2 md:flex-row md:items-center justify-between px-4">
        <MainListHeading title="Plan Management" />
        <CommonBreadcrump title="Plan Management" href="/plans" />
      </div>

      <div className="flex flex-col gap-6 p-6 bg-white rounded-lg">
        <div className="flex gap-2">
          <button type="button" className={tabClass("website")} onClick={() => setTab("website")}>
            Website Plans
          </button>
          <button type="button" className={tabClass("apple")} onClick={() => setTab("apple")}>
            Apple Products
          </button>
        </div>

        {tab === "website" ? <WebsitePlans /> : <AppleProducts />}
      </div>
    </div>
  );
};

export default PlanManagement;
