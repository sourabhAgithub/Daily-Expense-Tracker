import { afterEach, beforeAll, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { Modal } from "./ui";
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
afterEach(cleanup);
describe("modal close protection", () => {
  it("blocks close button and Escape while a save is pending", () => {
    const close = vi.fn();
    const { rerender } = render(
      <Modal title="Save expense" busy onClose={close}>
        Saving
      </Modal>,
    );
    expect(screen.getByRole("button", { name: "Close dialog" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    const canceled = new Event("cancel", { bubbles: false, cancelable: true });
    screen.getByRole("dialog").dispatchEvent(canceled);
    expect(canceled.defaultPrevented).toBe(true);
    expect(close).not.toHaveBeenCalled();
    rerender(
      <Modal title="Save expense" onClose={close}>
        Ready
      </Modal>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(close).toHaveBeenCalledOnce();
  });
});
