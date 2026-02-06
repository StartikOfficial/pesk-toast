import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastItem } from "@components/ToastItem";
import { ToastProvider } from "@/providers/ToastProvider";
import { useToast } from "@hooks/useToast";
import type { Toast, ToastInput } from "@app-types/types";

const TestTrigger = () => {
  const { addToast } = useToast();

  return (
    <button
      onClick={() =>
        addToast({ message: "Готово", type: "success", duration: 10000 })
      }
    >
      Показать тост
    </button>
  );
};

const MultiTrigger = ({
  toasts,
}: {
  toasts: (ToastInput & { label: string })[];
}) => {
  const { addToast } = useToast();
  return (
    <div>
      {toasts.map((t) => (
        <button key={t.label} onClick={() => addToast(t)}>
          {t.label}
        </button>
      ))}
    </div>
  );
};

describe("ToastItem", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // ─── Тестирование умного таймера ──────────────────────────────────────────

  it("при наведении ставит таймер на паузу и продолжает с оставшимся временем", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    const onRemove = vi.fn();
    const toast: Toast = {
      id: "toast-1",
      message: "Привет",
      type: "success",
      duration: 1000,
      updatedAt: 0,
    };

    render(<ToastItem toast={toast} onRemove={onRemove} />);

    const toastElement = screen.getByText("Привет").closest(".toast");
    if (!toastElement) {
      throw new Error("Toast element not found");
    }

    // Прошло 600 мс, затем наводим мышь → пауза
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    fireEvent.mouseEnter(toastElement);

    // Даже если пройдет ещё 500 мс в состоянии hover, удаление НЕ должно произойти
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    expect(onRemove).not.toHaveBeenCalled();

    // Уводим мышь → оставшиеся ~400 мс начинают отсчет
    fireEvent.mouseLeave(toastElement);
    await act(async () => {
      vi.advanceTimersByTime(399);
    });
    expect(onRemove).not.toHaveBeenCalled();

    // После оставшейся 1 мс срабатывает таймаут (старт анимации скрытия), затем 200 мс на выходную анимацию
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(onRemove).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("автоматически удаляет тост после duration + анимации скрытия", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    const onRemove = vi.fn();
    const toast: Toast = {
      id: "toast-2",
      message: "Автоудаление",
      type: "info",
      duration: 2000,
      updatedAt: 0,
    };

    render(<ToastItem toast={toast} onRemove={onRemove} />);

    // За мгновение до duration, еще не должен удалиться
    await act(async () => {
      vi.advanceTimersByTime(1999);
    });
    expect(onRemove).not.toHaveBeenCalled();

    // Ровно на duration, запускается скрытие (но removeToast ещё не вызван)
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(onRemove).not.toHaveBeenCalled();

    // После анимации выхода (200 мс), должен удалиться
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(onRemove).toHaveBeenCalledWith("toast-2");
  });

  it("можно закрыть вручную кнопкой '×'", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    const onRemove = vi.fn();
    const toast: Toast = {
      id: "toast-3",
      message: "Закрой меня",
      type: "warning",
      duration: 5000,
      updatedAt: 0,
    };

    render(<ToastItem toast={toast} onRemove={onRemove} />);

    const dismissBtn = screen.getByRole("button");
    fireEvent.click(dismissBtn);

    // После анимации скрытия тост должен удалиться
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(onRemove).toHaveBeenCalledWith("toast-3");
  });

  it("при маунте добавляет класс toast-show появления через requestAnimationFrame", async () => {
    const onRemove = vi.fn();
    const toast: Toast = {
      id: "toast-4",
      message: "Анимация",
      type: "success",
      duration: 3000,
      updatedAt: 0,
    };

    render(<ToastItem toast={toast} onRemove={onRemove} />);

    const toastEl = screen.getByText("Анимация").closest(".toast");

    // Изначально скрыт (до срабатывания rAF)
    expect(toastEl).toHaveClass("toast-hide");

    // После rAF элемент должен иметь класс toast-show
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    expect(toastEl).toHaveClass("toast-show");
  });

  // ─── Тесты для предотвращения дублирования ────────────────────────────────────────

  it("предотвратить появления тостов с одинаковыми message и type", () => {
    render(
      <ToastProvider>
        <TestTrigger />
      </ToastProvider>,
    );

    const button = screen.getByText("Показать тост");
    fireEvent.click(button);
    fireEvent.click(button);

    expect(screen.getAllByText("Готово")).toHaveLength(1);
  });

  it("показывает одновременно тосты с разными сообщениями и/или типами", () => {
    render(
      <ToastProvider>
        <MultiTrigger
          toasts={[
            { label: "Успех", message: "Готово", type: "success" },
            { label: "Ошибка", message: "Не удалось", type: "error" },
            {
              label: "Успех (другое сообщение)",
              message: "Тоже готово",
              type: "success",
            },
          ]}
        />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText("Успех"));
    fireEvent.click(screen.getByText("Ошибка"));
    fireEvent.click(screen.getByText("Успех (другое сообщение)"));

    expect(screen.getByText("Готово")).toBeInTheDocument();
    expect(screen.getByText("Не удалось")).toBeInTheDocument();
    expect(screen.getByText("Тоже готово")).toBeInTheDocument();
  });

  it("при добавлении дубля сбрасывает таймер существующего тоста (а не создает новый)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    render(
      <ToastProvider>
        <TestTrigger />
      </ToastProvider>,
    );

    const button = screen.getByText("Показать тост");
    const SAME_ID_TEXT = "Готово";

    // Добавление первого тоста
    fireEvent.click(button);
    expect(screen.getAllByText(SAME_ID_TEXT)).toHaveLength(1);

    // Ожидание 8 секунд из 10
    await act(async () => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getAllByText(SAME_ID_TEXT)).toHaveLength(1);

    // Добавляем дубль, таймер должен сброситься на полные 10 секунд
    fireEvent.click(button);
    expect(screen.getAllByText(SAME_ID_TEXT)).toHaveLength(1);

    // Еще через 8 секунд (итого 16 секунд с начала) тост все еще должен быть на месте,
    // потому что таймер был сброшен на t=8с и должен истечь на t=18с
    await act(async () => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.queryByText(SAME_ID_TEXT)).toBeInTheDocument();

    // После оставшихся 2 секунд + 200 мс анимации скрытия тост должен пропасть
    await act(async () => {
      vi.advanceTimersByTime(2200);
    });
    expect(screen.queryByText(SAME_ID_TEXT)).not.toBeInTheDocument();
  });
});
