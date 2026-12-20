"use client";

import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldLabel,
  Input,
  Modal,
} from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/api";

export function DangerZoneSection() {
  const router = useRouter();
  const { deleteAccount } = useAuth();
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handlePermanentDelete() {
    if (confirmText.trim() !== "DELETE") return;
    setErrorMsg(null);
    setIsDeleting(true);
    try {
      await deleteAccount();
      setConfirmModalOpen(false);
      router.replace("/login");
    } catch (error) {
      setErrorMsg(
        getErrorMessage(error, "Could not delete your account right now.")
      );
      setIsDeleting(false);
    }
  }

  return (
    <>
      <Card className="border-rose-200">
        <CardHeader className="border-rose-100 bg-rose-50/50">
          <CardTitle className="flex items-center gap-2 text-rose-900">
            <AlertTriangle className="h-4 w-4 text-rose-700" aria-hidden="true" />
            Permanent Account Deletion
          </CardTitle>
          <CardDescription className="text-rose-800/80">
            Deleting your account permanently removes your profile, observations,
            activities, goals, Care Circle links, and notifications. This
            action cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-end pt-4">
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              setConfirmText("");
              setErrorMsg(null);
              setConfirmModalOpen(true);
            }}
          >
            Delete Account
          </Button>
        </CardContent>
      </Card>

      <Modal
        open={confirmModalOpen}
        onClose={() => {
          if (!isDeleting) setConfirmModalOpen(false);
        }}
        title="Confirm Permanent Account Deletion"
        description="This immediately invalidates your tokens and permanently erases your account and wellness data."
      >
        <div className="space-y-4">
          {errorMsg ? <Alert variant="error">{errorMsg}</Alert> : null}

          <Alert variant="warning">
            Type <strong>DELETE</strong> below to confirm permanent account
            deletion.
          </Alert>

          <div>
            <FieldLabel htmlFor="delete-confirm-input" required>
              Confirmation phrase
            </FieldLabel>
            <Input
              id="delete-confirm-input"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setConfirmModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={confirmText.trim() !== "DELETE" || isDeleting}
              isLoading={isDeleting}
              onClick={handlePermanentDelete}
            >
              Confirm Permanent Deletion
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
