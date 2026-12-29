import { afterEach, describe, expect, test } from "bun:test";
import { act, fireEvent, render, renderHook, waitFor } from "@testing-library/react";
import { DEFAULT_LOCALE, commonT, setLocale } from "./i18n.ts";
import {
  AuthGate,
  COLOR_PALETTE,
  ColorDot,
  ColorPicker,
  ConfirmModal,
  EmptyState,
  FormActions,
  Icon,
  InlineCodeText,
  IntegrationSection,
  MembersSection,
  Modal,
  ModalSubmitButton,
  Navbar,
  OptionGroup,
  PageHeader,
  Pagination,
  ResourceActions,
  ResourceBreadcrumb,
  SettingsPage,
  SummaryStrip,
  TimeFrameFilter,
  Toast,
  useToast,
} from "./ui.tsx";

afterEach(() => {
  setLocale(DEFAULT_LOCALE);
});

describe("@siloggers/core UI components", () => {
  test("Icon renders requested icon class and falls back for unknown names", () => {
    const { container, rerender } = render(
      <Icon name="gear" className="text-muted" />
    );
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toBe("bi bi-gear text-muted");

    rerender(<Icon name="unknown-icon" />);
    expect(container.querySelector("svg path")).not.toBeNull();
  });

  test("InlineCodeText wraps backtick segments in <code> elements", () => {
    const { container } = render(
      <InlineCodeText text="Run `bun test` to check `src/`." />
    );
    const codes = Array.from(container.querySelectorAll("code")).map(
      (el) => el.textContent
    );
    expect(codes).toEqual(["bun test", "src/"]);
    expect(container.textContent).toBe("Run bun test to check src/.");
  });

  test("AuthGate shows loading state before check and retry button after check", () => {
    let retries = 0;
    const { getByText, queryByRole, rerender } = render(
      <AuthGate appName="Sicarlog" authChecked={false} onRetry={() => retries++} />
    );
    expect(getByText("Sicarlog")).toBeDefined();
    expect(getByText(commonT("syncing"))).toBeDefined();
    expect(queryByRole("button")).toBeNull();

    rerender(
      <AuthGate appName="Sicarlog" authChecked={true} onRetry={() => retries++} />
    );
    const retryBtn = getByText(commonT("retryAuth"));
    fireEvent.click(retryBtn);
    expect(retries).toBe(1);
  });

  test("Navbar hides sync button when synced and triggers sync when pending or offline", () => {
    let syncCalls = 0;
    const { container, rerender, getByText } = render(
      <Navbar
        appName="Sidaylog"
        isOnline={true}
        isSyncing={false}
        unsyncedCount={0}
        onTriggerSync={() => syncCalls++}
      >
        <span>extra-slot</span>
      </Navbar>
    );

    expect(getByText("extra-slot")).toBeDefined();
    const syncBtn = container.querySelector("button")!;
    expect(syncBtn.getAttribute("aria-hidden")).toBe("true");
    fireEvent.click(syncBtn);
    expect(syncCalls).toBe(0);

    rerender(
      <Navbar
        appName="Sidaylog"
        isOnline={true}
        isSyncing={false}
        unsyncedCount={3}
        onTriggerSync={() => syncCalls++}
      />
    );
    expect(syncBtn.getAttribute("aria-hidden")).toBe("false");
    expect(syncBtn.textContent).toContain("3");
    fireEvent.click(syncBtn);
    expect(syncCalls).toBe(1);

    rerender(
      <Navbar
        appName="Sidaylog"
        isOnline={false}
        isSyncing={false}
        unsyncedCount={0}
        onTriggerSync={() => syncCalls++}
      />
    );
    expect(syncBtn.getAttribute("aria-label")).toBe(commonT("offline", 0));

    rerender(
      <Navbar
        appName="Sidaylog"
        isOnline={true}
        isSyncing={true}
        unsyncedCount={1}
        onTriggerSync={() => syncCalls++}
      />
    );
    expect(container.querySelector(".spinner-border")).not.toBeNull();
  });

  test("Modal opens, closes via close button/backdrop/Escape, and respects disableClose", () => {
    let closes = 0;
    const { container, queryByRole, rerender } = render(
      <Modal open={false} onClose={() => closes++} title="Edit">
        <p>Body</p>
      </Modal>
    );
    expect(queryByRole("dialog")).toBeNull();

    rerender(
      <Modal open={true} onClose={() => closes++} title="Edit" size="sm">
        <p>Body</p>
      </Modal>
    );
    expect(queryByRole("dialog")).not.toBeNull();
    expect(container.querySelector(".modal-sm")).not.toBeNull();

    fireEvent.click(container.querySelector(".btn-close")!);
    fireEvent.click(container.querySelector(".modal-backdrop")!);
    fireEvent.click(queryByRole("dialog")!);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(closes).toBe(4);

    rerender(
      <Modal open={true} onClose={() => closes++} title="Locked" disableClose>
        <p>Body</p>
      </Modal>
    );
    fireEvent.click(container.querySelector(".modal-backdrop")!);
    fireEvent.click(queryByRole("dialog")!);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(closes).toBe(4);
  });

  test("ModalSubmitButton disables and shows spinner while submitting", () => {
    const { container, getByRole, rerender } = render(
      <ModalSubmitButton label="Save" submitting={false} variant="danger" size="sm" />
    );
    const btn = getByRole("button") as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    expect(container.querySelector(".spinner-border")).toBeNull();

    rerender(<ModalSubmitButton label="Save" submitting={true} />);
    expect(btn.disabled).toBe(true);
    expect(container.querySelector(".spinner-border")).not.toBeNull();
  });

  test("ConfirmModal runs async onConfirm and closes afterwards", async () => {
    let confirmed = 0;
    let closed = 0;
    const { getByText } = render(
      <ConfirmModal
        open={true}
        question="Delete item?"
        onConfirm={async () => {
          confirmed++;
        }}
        onClose={() => closed++}
      />
    );

    expect(getByText("Delete item?")).toBeDefined();
    fireEvent.click(getByText(commonT("deleteAction")));

    await waitFor(() => {
      expect(confirmed).toBe(1);
      expect(closed).toBe(1);
    });
  });

  test("useToast and Toast show, auto-dismiss, and allow manual dismiss", async () => {
    const { result } = renderHook(() => useToast(20));
    expect(result.current.message).toBeNull();

    act(() => result.current.showToast("Saved!"));
    expect(result.current.message).toBe("Saved!");

    await waitFor(() => {
      expect(result.current.message).toBeNull();
    });

    act(() => result.current.showToast("Manual"));
    let dismissed = 0;
    const { getByText, getByLabelText, rerender } = render(
      <Toast message={result.current.message} onDismiss={() => dismissed++} />
    );
    expect(getByText("Manual")).toBeDefined();
    fireEvent.click(getByLabelText(commonT("close")));
    expect(dismissed).toBe(1);

    act(() => result.current.dismissToast());
    rerender(<Toast message={result.current.message} onDismiss={() => dismissed++} />);
    expect(result.current.message).toBeNull();
  });

  test("EmptyState, PageHeader, ResourceBreadcrumb, ResourceActions, FormActions, and ColorDot render properly", () => {
    let deleted = 0;
    const { container, getByText, getByLabelText } = render(
      <div>
        <EmptyState
          title="Nothing here"
          description="Add one"
          action={<a href="#/new">Create</a>}
        />
        <EmptyState
          title="Empty list"
          actionHref="#/items/new"
          actionLabel="Add item"
          actionIcon="plus-lg"
        />
        <PageHeader
          title="Vehicles"
          actionHref="#/vehicles/new"
          actionLabel="New vehicle"
          actionIcon="plus-lg"
        />
        <ResourceBreadcrumb
          name="Corolla"
          href="#/vehicles"
          color="#0d6efd"
          parent={{ label: "Sharing", href: "#/vehicles/v1/integrations" }}
          section="New webhook"
        />
        <ResourceActions
          integrationsHref="#/int"
          editHref="#/edit"
          onDelete={() => deleted++}
        />
        <FormActions cancelHref="#/back" submitLabel="Save" submitting={true} />
        <ColorDot color={null} />
      </div>
    );

    expect(getByText("Nothing here")).toBeDefined();
    expect(getByText("Empty list")).toBeDefined();
    expect(getByText("Add item").closest("a")?.getAttribute("href")).toBe(
      "#/items/new"
    );
    expect(getByText("Vehicles")).toBeDefined();
    expect(getByText("Corolla")).toBeDefined();
    expect(getByText("Sharing")).toBeDefined();
    expect(getByText("New webhook")).toBeDefined();
    expect(container.querySelectorAll("span.rounded-circle")).toHaveLength(1);

    fireEvent.click(getByLabelText(commonT("deleteAction")));
    expect(deleted).toBe(1);

    const submitBtn = getByText("Save").closest("button") as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
  });

  test("OptionGroup and ColorPicker emit selected values and null for none", () => {
    const selected: Array<string | null> = [];
    const { getByLabelText, getByText } = render(
      <div>
        <OptionGroup
          label="Mode"
          value="a"
          options={[
            { value: "a", content: "Alpha" },
            { value: "b", content: "Beta" },
          ]}
          onChange={(v) => selected.push(v)}
        />
        <ColorPicker
          value={COLOR_PALETTE[0]!.value}
          onChange={(c) => selected.push(c)}
        />
      </div>
    );

    fireEvent.click(getByText("Beta"));
    fireEvent.click(getByLabelText(commonT("colorNone")));
    fireEvent.click(getByLabelText(commonT(COLOR_PALETTE[1]!.labelKey)));

    expect(selected).toEqual(["b", null, COLOR_PALETTE[1]!.value]);
  });

  test("Pagination handles single page, countLabel, and page navigation bounds", () => {
    const pages: number[] = [];
    const { container, getByText, rerender } = render(
      <Pagination
        currentPage={1}
        totalPages={1}
        ariaLabel="Items"
        onPageChange={(p) => pages.push(p)}
      />
    );
    expect(container.innerHTML).toBe("");

    rerender(
      <Pagination
        currentPage={1}
        totalPages={1}
        ariaLabel="Items"
        countLabel="3 items"
        onPageChange={(p) => pages.push(p)}
      />
    );
    expect(getByText("3 items")).toBeDefined();

    rerender(
      <Pagination
        currentPage={2}
        totalPages={3}
        ariaLabel="Items"
        countLabel="25 items"
        onPageChange={(p) => pages.push(p)}
      />
    );
    fireEvent.click(getByText(commonT("prevPage")));
    fireEvent.click(getByText(commonT("nextPage")));
    expect(pages).toEqual([1, 3]);
  });

  test("IntegrationSection copies links, renders empty/populated states, and deletes with confirmation", async () => {
    const copied: string[] = [];
    const toasts: string[] = [];
    const deletedIds: string[] = [];

    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copied.push(text);
        },
      },
    });

    try {
      const { getByText, getByLabelText, rerender } = render(
        <IntegrationSection
          title="Webhooks"
          description="Trigger remotely"
          createHref="#/new"
          createLabel="New"
          emptyText="No webhooks yet"
          deleteLabel="Delete webhook"
          confirmDelete={(label) => `Remove ${label}?`}
          deletedToast="Deleted!"
          items={[]}
          onDelete={async (id) => {
            deletedIds.push(id);
          }}
          onToast={(m) => toasts.push(m)}
        />
      );
      expect(getByText("No webhooks yet")).toBeDefined();

      rerender(
        <IntegrationSection
          title="Webhooks"
          description="Trigger remotely"
          createHref="#/new"
          createLabel="New"
          emptyText="No webhooks yet"
          deleteLabel="Delete webhook"
          confirmDelete={(label) => `Remove ${label}?`}
          deletedToast="Deleted!"
          items={[
            {
              id: "wh-1",
              label: "Shortcuts",
              summary: "7d",
              synced: 0,
              urls: [
                { format: "JSON", url: "https://example.com/hook", copyLabel: "Copy JSON" },
              ],
            },
          ]}
          onDelete={async (id) => {
            deletedIds.push(id);
          }}
          onToast={(m) => toasts.push(m)}
        />
      );

      expect(getByText(commonT("pendingSync"))).toBeDefined();
      fireEvent.click(getByLabelText("Copy JSON"));
      await waitFor(() => {
        expect(copied).toEqual(["https://example.com/hook"]);
        expect(toasts).toContain(commonT("linkCopied"));
      });

      fireEvent.click(getByLabelText("Delete webhook"));
      expect(getByText("Remove Shortcuts?")).toBeDefined();
      fireEvent.click(getByText(commonT("deleteAction")));

      await waitFor(() => {
        expect(deletedIds).toEqual(["wh-1"]);
        expect(toasts).toContain("Deleted!");
      });
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      });
    }
  });

  test("MembersSection deduplicates members, prevents duplicates/owner, adds and removes members", async () => {
    const added: string[] = [];
    const removed: string[] = [];
    const toasts: string[] = [];

    const { getByPlaceholderText, getByText, getByLabelText } = render(
      <MembersSection
        description="Share access"
        owner="alice"
        members={[
          { id: "m1", member_id: "bob", synced: 0 },
          { id: "m2", member_id: "bob", synced: 1 },
        ]}
        onAdd={async (u) => {
          added.push(u);
        }}
        onRemove={async (id) => {
          removed.push(id);
        }}
        onToast={(m) => toasts.push(m)}
      />
    );

    const input = getByPlaceholderText(commonT("memberPlaceholder"));

    // Duplicate owner
    fireEvent.change(input, { target: { value: "alice" } });
    fireEvent.submit(input.closest("form")!);
    await waitFor(() => {
      expect(getByText(commonT("memberAlreadyAdded"))).toBeDefined();
    });

    // Valid new member
    fireEvent.change(input, { target: { value: "  charlie  " } });
    fireEvent.submit(input.closest("form")!);
    await waitFor(() => {
      expect(added).toEqual(["charlie"]);
      expect(toasts).toContain(commonT("memberAddedToast"));
    });

    // Remove member via confirm modal
    fireEvent.click(getByLabelText(commonT("removeMember")));
    fireEvent.click(getByText(commonT("deleteAction")));
    await waitFor(() => {
      expect(removed).toEqual(["bob"]);
      expect(toasts).toContain(commonT("memberRemovedToast"));
    });
  });

  test("SettingsPage handles theme, locale, export, sync, and logout", async () => {
    const themes: string[] = [];
    let syncs = 0;
    let logouts = 0;
    let exports = 0;

    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = () => "blob:test";
    URL.revokeObjectURL = () => {};

    try {
      const { getByLabelText, getByText, unmount } = render(
        <SettingsPage
          appName="Sicarlog"
          version="1.2.3"
          user="alice"
          isOnline={true}
          isSyncing={false}
          unsyncedCount={0}
          theme="system"
          exportPrefix="sicarlog"
          onTriggerSync={() => syncs++}
          onChangeTheme={(th) => themes.push(th)}
          onExport={async () => {
            exports++;
            return { ok: true };
          }}
          onLogout={() => logouts++}
        />
      );

      expect(getByText("alice")).toBeDefined();
      const versionLink = getByText("v1.2.3").closest("a");
      expect(versionLink?.getAttribute("href")).toBeTruthy();
      expect(versionLink?.parentElement?.textContent).toBe("Sicarlog · v1.2.3");

      fireEvent.click(getByLabelText(commonT("themeDark")));
      fireEvent.click(getByLabelText(commonT("themeLight")));
      expect(themes).toEqual(["dark", "light"]);

      fireEvent.click(getByLabelText("Español"));
      expect(document.documentElement.lang).toBe("es");

      fireEvent.click(getByText(commonT("exportJson")));
      await waitFor(() => {
        expect(exports).toBe(1);
      });

      fireEvent.click(getByText(commonT("syncNow")));
      fireEvent.click(getByText(commonT("logout")));
      expect(syncs).toBe(1);
      expect(logouts).toBe(1);

      unmount();
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });

  test("TimeFrameFilter renders presets, marks active option, and calls onChange", () => {
    const selected: string[] = [];
    const { getByRole } = render(
      <TimeFrameFilter value="30d" onChange={(next) => selected.push(next)} />
    );

    const group = getByRole("group", { name: commonT("timeFrameLabel") });
    expect(group).toBeDefined();
    expect(
      getByRole("button", { name: commonT("timeFrame30d") }).getAttribute(
        "aria-pressed"
      )
    ).toBe("true");
    expect(
      getByRole("button", { name: commonT("timeFrame7d") }).getAttribute(
        "aria-pressed"
      )
    ).toBe("false");

    fireEvent.click(getByRole("button", { name: commonT("timeFrame12m") }));
    fireEvent.click(getByRole("button", { name: commonT("timeFrameAll") }));
    expect(selected).toEqual(["12m", "all"]);
  });

  test("SummaryStrip renders items and returns null when empty", () => {
    const { container, getByText, rerender } = render(
      <SummaryStrip items={[]} />
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <SummaryStrip
        items={[
          { label: "Total", value: "$100" },
          { label: "Average", value: "$50" },
        ]}
      />
    );
    expect(getByText("Total")).toBeDefined();
    expect(getByText("$100")).toBeDefined();
    expect(getByText("Average")).toBeDefined();
    expect(getByText("$50")).toBeDefined();
  });
});
