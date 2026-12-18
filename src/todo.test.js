import {
  createTask,
  toggleTask,
  addTask,
  removeTask,
  findTask,
  countActive,
  summarizeTasks,
  loadTasks,
  scheduleAutosave,
} from "./todo";

describe("createTask", () => {
  test("создаёт активную задачу", () => {
    expect(createTask("Хлеб")).toEqual({ title: "Хлеб", done: false });
  });

  test.each([[""], [null], [undefined]])(
    "бросает ошибку на входе %p",
    (bad) => {
      expect(() => createTask(bad)).toThrow("Название задачи обязательно");
    }
  );
});

describe("toggleTask", () => {
  test("инвертирует done в обе стороны", () => {
    expect(toggleTask({ title: "A", done: false })).toEqual({
      title: "A",
      done: true,
    });
    expect(toggleTask({ title: "A", done: true })).toEqual({
      title: "A",
      done: false,
    });
  });

  test("не мутирует исходную задачу", () => {
    const task = { title: "A", done: false };
    const result = toggleTask(task);
    expect(task).toEqual({ title: "A", done: false });
    expect(result).not.toBe(task);
  });
});

describe("addTask", () => {
  test("возвращает новый массив с добавленной задачей", () => {
    const tasks = [{ title: "A", done: false }];
    expect(addTask(tasks, "B")).toEqual([
      { title: "A", done: false },
      { title: "B", done: false },
    ]);
  });

  test("не мутирует исходный массив", () => {
    const tasks = [{ title: "A", done: false }];
    const result = addTask(tasks, "B");
    expect(tasks).toEqual([{ title: "A", done: false }]);
    expect(result).not.toBe(tasks);
  });

  test("бросает ошибку на пустом названии", () => {
    expect(() => addTask([], "")).toThrow("Название задачи обязательно");
  });
});

describe("removeTask", () => {
  const tasks = [
    { title: "A", done: false },
    { title: "B", done: true },
  ];

  test("возвращает массив без удалённой задачи", () => {
    expect(removeTask(tasks, "A")).toEqual([{ title: "B", done: true }]);
  });

  test("несуществующее название ничего не удаляет", () => {
    expect(removeTask(tasks, "Z")).toEqual(tasks);
  });

  test("не мутирует исходный массив", () => {
    const result = removeTask(tasks, "A");
    expect(tasks).toHaveLength(2);
    expect(result).not.toBe(tasks);
  });
});

describe("findTask", () => {
  const tasks = [{ title: "A", done: false }];

  test("находит задачу по названию", () => {
    expect(findTask(tasks, "A")).toBeDefined();
    expect(findTask(tasks, "A")).toEqual({ title: "A", done: false });
  });

  test("возвращает undefined, если задачи нет", () => {
    expect(findTask(tasks, "Z")).toBeUndefined();
  });
});

describe("countActive", () => {
  test("0 для пустого списка", () => {
    expect(countActive([])).toBe(0);
  });

  test("считает только невыполненные", () => {
    const tasks = [
      { title: "A", done: false },
      { title: "B", done: true },
      { title: "C", done: false },
    ];
    expect(countActive(tasks)).toBe(2);
  });
});

describe("summarizeTasks", () => {
  test("снимок сводки", () => {
    const tasks = [
      { title: "A", done: false },
      { title: "B", done: true },
      { title: "C", done: false },
    ];
    expect(summarizeTasks(tasks)).toMatchSnapshot();
  });

  test("сводка пустого списка", () => {
    expect(summarizeTasks([])).toEqual({
      total: 0,
      active: 0,
      done: 0,
      titles: [],
    });
  });
});

describe("loadTasks", () => {
  test("превращает названия в задачи и вызывает api один раз", async () => {
    const api = { fetchTitles: jest.fn().mockResolvedValue(["A", "B"]) };
    const tasks = await loadTasks(api);
    expect(tasks).toEqual([
      { title: "A", done: false },
      { title: "B", done: false },
    ]);
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });

  test("пробрасывает ошибку сети", async () => {
    const api = {
      fetchTitles: jest.fn().mockRejectedValue(new Error("Сеть недоступна")),
    };
    await expect(loadTasks(api)).rejects.toThrow("Сеть недоступна");
  });
});

describe("scheduleAutosave", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("сохраняет только после заданной задержки", () => {
    const storage = { save: jest.fn() };
    const tasks = [{ title: "A", done: false }];

    scheduleAutosave(storage, tasks, 500);
    expect(storage.save).not.toHaveBeenCalled();

    jest.advanceTimersByTime(500);
    expect(storage.save).toHaveBeenCalledWith(tasks);
    expect(storage.save).toHaveBeenCalledTimes(1);
  });

  test("задержка по умолчанию — 1000 мс", () => {
    const storage = { save: jest.fn() };

    scheduleAutosave(storage, []);
    jest.advanceTimersByTime(999);
    expect(storage.save).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(storage.save).toHaveBeenCalledWith([]);
  });

  test("возвращает id таймера, который можно отменить", () => {
    const storage = { save: jest.fn() };
    const id = scheduleAutosave(storage, []);
    expect(id).toBeDefined();

    clearTimeout(id);
    jest.advanceTimersByTime(2000);
    expect(storage.save).not.toHaveBeenCalled();
  });
});
