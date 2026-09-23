import {
  afterEach,
  beforeEach,
  beforeAll,
  describe,
  it,
  expect,
  vi,
} from "vitest";
import { StrictMode } from "react";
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
beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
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

  it("restores the page position and existing styles after closing, including StrictMode cleanup", () => {
    vi.spyOn(window, "scrollY", "get").mockReturnValue(320);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      window.innerWidth - 15,
    );
    const originalBody = document.body.style.cssText;
    const originalRoot = document.documentElement.style.cssText;
    document.body.style.paddingRight = "8px";
    document.body.style.backgroundColor = "red";
    document.documentElement.style.overflow = "auto";
    try {
      const { unmount } = render(
        <StrictMode>
          <Modal title="Edit expense" onClose={() => {}}>
            Form
          </Modal>
        </StrictMode>,
      );
      expect(document.body.style.position).toBe("fixed");
      expect(document.body.style.top).toBe("-320px");
      expect(document.documentElement.style.overflow).toBe("hidden");
      expect(
        parseFloat(
          getComputedStyle(document.body).paddingRight.replace("calc(", ""),
        ),
      ).toBe(23);
      unmount();
      expect(document.body.style.position).toBe("");
      expect(document.body.style.top).toBe("");
      expect(document.body.style.paddingRight).toBe("8px");
      expect(document.body.style.backgroundColor).toBe("red");
      expect(document.documentElement.style.overflow).toBe("auto");
      expect(window.scrollTo).toHaveBeenLastCalledWith({
        left: 0,
        top: 320,
        behavior: "instant",
      });
    } finally {
      document.body.style.cssText = originalBody;
      document.documentElement.style.cssText = originalRoot;
    }
  });
});
