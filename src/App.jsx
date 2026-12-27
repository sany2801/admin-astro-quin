import {useEffect, useMemo, useState} from "react";
import {onAuthChange, signIn, signOut} from "./auth.js";
import {
  LayoutDashboard,
  Gem,
  Layers3,
  Plus,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  Package,
  Eye,
  ArrowUpRight,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Store,
  FileSpreadsheet,
  Image as ImageIcon,
  LogOut,
} from "lucide-react";
import {
  CategoryEditor,
  ConfirmDelete,
  ProductEditor,
  photoUrl,
} from "./Editors";
import {ExcelImport} from "./ExcelImport";
import {
  storeProductPhotos,
  cloudPhotosEnabled,
  removeUnreferencedPhotos,
} from "./cloud-photos";
import {ADMIN_UID, cloudMode, cloudRequest} from "./cloud-catalog";

const navigation = [
  {id: "overview", label: "Обзор", icon: LayoutDashboard},
  {id: "products", label: "Товары", icon: Gem},
  {id: "categories", label: "Категории", icon: Layers3},
];

async function request(method = "GET", body) {
  if (cloudMode) return cloudRequest(method, body);
  const response = await fetch("/api/catalog", {
    method,
    headers: body ? {"Content-Type": "application/json"} : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "Не удалось сохранить каталог.");
  return data;
}

function Brand() {
  return (
    <div className="brand">
      <div className="brand-symbol">
        A<span>Q</span>
      </div>
      <div className="brand-name">
        ASTA QUEEN<small>Панель управления</small>
      </div>
    </div>
  );
}

function Sidebar({view, setView, open, onClose}) {
  return (
    <>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label="Закрыть меню"
          onClick={onClose}
        />
      )}
      <aside className={"sidebar" + (open ? " sidebar-open" : "")}>
        <div className="sidebar-brand">
          <Brand />
          <button
            className="sidebar-close"
            aria-label="Закрыть меню"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <p className="sidebar-label">Рабочее пространство</p>
        <nav aria-label="Разделы панели">
          {navigation.map(({id, label, icon: Icon}) => (
            <button
              key={id}
              className={"nav-item" + (view === id ? " selected" : "")}
              onClick={() => {
                setView(id);
                onClose();
              }}
              aria-current={view === id ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="connection-dot" />
          <div>
            {cloudMode ? "Облачный каталог" : "Локальный каталог"}
            <small>Связан с Asta Queen</small>
          </div>
        </div>
      </aside>
    </>
  );
}

function ProductTable({products, onEdit, onDelete, title, action}) {
  return (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Каталог</p>
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {products.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Товар</th>
                <th>Категория</th>
                <th>Цена</th>
                <th>Статус</th>
                <th>
                  <span className="sr-only">Действия</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="product-cell">
                      {product.image ? (
                        <img src={photoUrl(product.image)} alt="" />
                      ) : (
                        <div className="thumb-empty">
                          <ImageIcon size={18} />
                        </div>
                      )}
                      <div>
                        <strong>{product.name}</strong>
                        <small>#{product.id.slice(0, 8)}</small>
                      </div>
                    </div>
                  </td>
                  <td>{product.category}</td>
                  <td className="price-cell">
                    {Number(product.price).toLocaleString("ru-RU")} BYN
                  </td>
                  <td>
                    <span
                      className={
                        "status " +
                        (product.active !== false ? "active" : "draft")
                      }
                    >
                      <i />
                      {product.active !== false ? "На витрине" : "Скрыт"}
                    </span>
                  </td>
                  <td>
                    <div className="product-actions">
                      <button
                        className="icon-btn"
                        title="Редактировать"
                        aria-label={"Редактировать " + product.name}
                        onClick={() => onEdit(product)}
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        className="icon-btn delete-icon"
                        title="Удалить"
                        aria-label={"Удалить " + product.name}
                        onClick={() => onDelete(product)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <Package size={28} />
          <p>Товары не найдены</p>
          <small>Измените фильтры или добавьте новый товар.</small>
        </div>
      )}
    </section>
  );
}

function Overview({catalog, onEdit, onDelete, onAdd, onImport, setView}) {
  const active = catalog.products.filter((p) => p.active !== false).length;
  const stats = [
    {
      label: "Всего товаров",
      value: catalog.products.length,
      icon: Gem,
      note: "В каталоге",
    },
    {label: "На витрине", value: active, icon: Eye, note: "Видны покупателям"},
    {
      label: "Категории",
      value: catalog.categories.length,
      icon: Layers3,
      note: "Группы товаров",
    },
  ];
  return (
    <>
      <section className="welcome-banner">
        <div className="welcome-copy">
          <p className="eyebrow">Asta Queen · Управление</p>
          <h1>Каталог под контролем</h1>
          <p>
            Создавайте украшения, обновляйте фотографии и управляйте витриной в
            одном месте.
          </p>
          <div className="heading-actions">
            <button className="primary-btn" onClick={onAdd}>
              <Plus size={18} /> Добавить товар
            </button>
            <button className="secondary-btn" onClick={onImport}>
              <FileSpreadsheet size={18} /> Импорт Excel
            </button>
          </div>
        </div>
        <div
          className="welcome-image"
          style={{
            backgroundImage: "url(" + import.meta.env.BASE_URL + "brand.webp)",
          }}
          aria-hidden="true"
        />
      </section>
      <div className="stats-grid">
        {stats.map(({label, value, icon: Icon, note}) => (
          <div className="stat-card" key={label}>
            <div className="stat-icon">
              <Icon size={21} />
            </div>
            <div>
              <p>{label}</p>
              <strong>{value}</strong>
              <small>{note}</small>
            </div>
          </div>
        ))}
      </div>
      <ProductTable
        products={catalog.products.slice(0, 6)}
        onEdit={onEdit}
        onDelete={onDelete}
        title="Товары каталога"
        action={
          <button className="text-btn" onClick={() => setView("products")}>
            Все товары <ArrowUpRight size={16} />
          </button>
        }
      />
    </>
  );
}

function Products({catalog, onEdit, onDelete, onAdd, onImport}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const filtered = useMemo(
    () =>
      catalog.products.filter(
        (p) =>
          p.name.toLowerCase().includes(query.trim().toLowerCase()) &&
          (!category || p.category === category) &&
          (!status ||
            (status === "active" ? p.active !== false : p.active === false)),
      ),
    [catalog, query, category, status],
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Управление каталогом</p>
          <h1>Товары</h1>
          <p className="muted">Фотографии, цены и информация об украшениях.</p>
        </div>
        <div className="heading-actions">
          <button className="secondary-btn" onClick={onImport}>
            <FileSpreadsheet size={18} /> Импорт Excel
          </button>
          <button className="primary-btn" onClick={onAdd}>
            <Plus size={18} /> Добавить товар
          </button>
        </div>
      </div>
      <section className="panel">
        <div className="toolbar">
          <label className="search-field">
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по названию"
              aria-label="Поиск по названию"
            />
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Фильтр по категории"
          >
            <option value="">Все категории</option>
            {catalog.categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Фильтр по статусу"
          >
            <option value="">Все статусы</option>
            <option value="active">На витрине</option>
            <option value="draft">Скрыты</option>
          </select>
        </div>
      </section>
      <ProductTable
        products={filtered}
        onEdit={onEdit}
        onDelete={onDelete}
        title={"Товары · " + filtered.length}
      />
    </>
  );
}

function Categories({catalog, onAdd, onEdit, onDelete}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Управление каталогом</p>
          <h1>Категории</h1>
          <p className="muted">Группируйте украшения для удобной навигации.</p>
        </div>
        <button className="primary-btn" onClick={onAdd}>
          <Plus size={18} /> Добавить категорию
        </button>
      </div>
      <section className="panel category-list">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Каталог</p>
            <h2>Все категории · {catalog.categories.length}</h2>
          </div>
        </div>
        {catalog.categories.length ? (
          catalog.categories.map((category) => {
            const count = catalog.products.filter(
              (p) => p.category === category,
            ).length;
            return (
              <div className="category-row" key={category}>
                <div className="stat-icon">
                  <Layers3 size={19} />
                </div>
                <div className="category-name">
                  <strong>{category}</strong>
                  <small>Товаров: {count}</small>
                </div>
                <button
                  className="icon-btn"
                  onClick={() => onEdit(category)}
                  aria-label={"Редактировать " + category}
                >
                  <Pencil size={17} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => onDelete(category)}
                  disabled={count > 0}
                  title={
                    count
                      ? "Сначала перенесите товары в другую категорию"
                      : "Удалить категорию"
                  }
                  aria-label={"Удалить " + category}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            );
          })
        ) : (
          <div className="empty-state">
            <Layers3 size={28} />
            <p>Категорий пока нет</p>
          </div>
        )}
        <p className="category-hint">
          Категорию с товарами можно переименовать. Для удаления сначала
          перенесите товары в другую категорию.
        </p>
      </section>
    </>
  );
}

function LoginPage({onSubmit, busy, error}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (await onSubmit(email.trim(), password)) setPassword("");
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <Brand />
        <p className="eyebrow auth-eyebrow">Asta Queen · Управление</p>
        <h1>Вход в панель</h1>
        <p className="muted">
          Войдите в существующий аккаунт администратора, чтобы управлять
          каталогом.
        </p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={busy}
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={busy}
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary-btn" type="submit" disabled={busy}>
            {busy ? "Выполняется вход…" : "Войти"}
          </button>
        </form>
      </section>
    </main>
  );
}

function AccessDeniedPage({onSignOut, busy, error}) {
  return (
    <main className="auth-screen">
      <section className="auth-card">
        <Brand />
        <p className="eyebrow auth-eyebrow">Asta Queen · Управление</p>
        <h1>Нет доступа</h1>
        <p className="muted">
          Эта учётная запись не является администратором каталога.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="primary-btn auth-action"
          type="button"
          onClick={onSignOut}
          disabled={busy}
        >
          <LogOut size={17} />
          {busy ? "Выходим…" : "Выйти"}
        </button>
      </section>
    </main>
  );
}

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [view, setView] = useState("overview");
  const [editor, setEditor] = useState(null);
  const [deletion, setDeletion] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [menu, setMenu] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!cloudMode) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthChange((nextSession) => {
      setSession(nextSession);
      if (!nextSession || nextSession.user?.id !== ADMIN_UID) {
        setCatalog(null);
        setEditor(null);
        setDeletion(null);
        setImportOpen(false);
      }
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (cloudMode && (!session || session.user?.id !== ADMIN_UID)) {
      setCatalog(null);
      return;
    }

    let alive = true;

    request()
      .then((data) => {
        if (alive) setCatalog(data);
      })
      .catch((err) => {
        if (alive) setError(err.message);
      });

    return () => {
      alive = false;
    };
  }, [session, authLoading]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function save(next, message, close = true) {
    setBusy(true);
    setError("");
    try {
      const updated = await request("PUT", next);
      setCatalog(updated);
      if (close) {
        setEditor(null);
        setDeletion(null);
      }
      setToast(message);
      try {
        await removeUnreferencedPhotos(catalog, updated);
      } catch (cleanupError) {
        setError(cleanupError.message);
      }
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  function openEditor(value) {
    setError("");
    setEditor(value);
  }
  async function saveProduct(product) {
    setBusy(true);
    setError("");
    try {
      const prepared = await storeProductPhotos(product);
      const exists = catalog.products.some((p) => p.id === prepared.id);
      await save(
        {
          ...catalog,
          products: exists
            ? catalog.products.map((p) => (p.id === prepared.id ? prepared : p))
            : [prepared, ...catalog.products],
        },
        "Товар сохранён",
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  function saveCategory(name) {
    const old = editor.category;
    const next = {
      ...catalog,
      categories: old
        ? catalog.categories.map((c) => (c === old ? name : c))
        : [...catalog.categories, name],
      products: old
        ? catalog.products.map((p) =>
            p.category === old ? {...p, category: name} : p,
          )
        : catalog.products,
    };
    save(next, "Категория сохранена");
  }
  function confirmDelete() {
    if (deletion.type === "product") {
      save(
        {
          ...catalog,
          products: catalog.products.filter(
            (p) => p.id !== deletion.product.id,
          ),
        },
        "Товар удалён",
      );
    } else {
      save(
        {
          ...catalog,
          categories: catalog.categories.filter((c) => c !== deletion.category),
        },
        "Категория удалена",
      );
    }
  }
  async function importProducts(products) {
    setBusy(true);
    try {
      const prepared = [];
      for (const product of products)
        prepared.push(await storeProductPhotos(product));
      const categories = [...catalog.categories];
      const normalized = prepared.map((product) => {
        let category = categories.find(
          (name) =>
            name.toLocaleLowerCase("ru-RU") ===
            product.category.toLocaleLowerCase("ru-RU"),
        );
        if (!category) {
          category = product.category;
          categories.push(category);
        }
        return {...product, category};
      });
      const next = {
        ...catalog,
        categories,
        products: [...normalized, ...catalog.products],
      };
      if (new Blob([JSON.stringify(next)]).size > 32 * 1024 * 1024)
        throw new Error(
          "Каталог превысит 32 МБ. Уменьшите число или размер фотографий.",
        );
      if (await save(next, "Импортировано товаров: " + normalized.length))
        setImportOpen(false);
    } finally {
      setBusy(false);
    }
  }
  const addProduct = () => openEditor({type: "product"});
  const editProduct = (product) => openEditor({type: "product", product});
  const deleteProduct = (product) => {
    setError("");
    setDeletion({type: "product", product});
  };

  async function handleSignIn(email, password) {
    setAuthBusy(true);
    setAuthError("");
    try {
      await signIn(email, password);
      return true;
    } catch {
      setAuthError("Не удалось войти. Проверьте email и пароль.");
      return false;
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    setAuthError("");
    try {
      await signOut();
      setSession(null);
      return true;
    } catch {
      setAuthError("Не удалось завершить сеанс. Попробуйте ещё раз.");
      return false;
    } finally {
      setAuthBusy(false);
    }
  }

  if (cloudMode && authLoading) {
    return (
      <main className="auth-screen">
        <section className="auth-card auth-loading">Проверяем сессию…</section>
      </main>
    );
  }

  if (cloudMode && !session) {
    return (
      <LoginPage
        onSubmit={handleSignIn}
        busy={authBusy}
        error={authError}
      />
    );
  }

  if (cloudMode && session.user?.id !== ADMIN_UID) {
    return (
      <AccessDeniedPage
        onSignOut={handleSignOut}
        busy={authBusy}
        error={authError}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        setView={setView}
        open={menu}
        onClose={() => setMenu(false)}
      />
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-btn mobile-menu"
              onClick={() => setMenu(true)}
              aria-label="Открыть меню"
            >
              <Menu size={21} />
            </button>
            <span>Панель управления</span>
            <span className="crumb-divider">/</span>
            <strong>{navigation.find((n) => n.id === view)?.label}</strong>
          </div>
          <div className="topbar-actions">
            <a
              className="store-link"
              href={
                cloudMode ? "https://astaqueen.by/" : "http://127.0.0.1:5173/"
              }
              target="_blank"
              rel="noreferrer"
            >
              <Store size={17} />
              <span>Открыть витрину</span>
              <ExternalLink size={14} />
            </a>
            {cloudMode && (
              <button
                className="sign-out-btn"
                type="button"
                onClick={handleSignOut}
                disabled={authBusy}
              >
                <LogOut size={16} />
                <span>Выйти</span>
              </button>
            )}
          </div>
        </header>
        <main className="content">
          <p className="muted">
            {cloudPhotosEnabled
              ? "Новые фотографии сохраняются в Supabase."
              : "Фотографии пока сохраняются локально. Облачная загрузка ещё не включена."}
          </p>
          {error && !editor && !deletion && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              {error}
            </div>
          )}
          {!catalog ? (
            <div className="loading">
              {error
                ? cloudMode
                  ? "Облачный каталог ещё не подключён."
                  : "Проверьте запуск магазина и обновите страницу."
                : "Загрузка каталога…"}
            </div>
          ) : (
            <>
              {view === "overview" && (
                <Overview
                  catalog={catalog}
                  onEdit={editProduct}
                  onDelete={deleteProduct}
                  onAdd={addProduct}
                  onImport={() => {
                    setError("");
                    setImportOpen(true);
                  }}
                  setView={setView}
                />
              )}
              {view === "products" && (
                <Products
                  catalog={catalog}
                  onEdit={editProduct}
                  onDelete={deleteProduct}
                  onAdd={addProduct}
                  onImport={() => {
                    setError("");
                    setImportOpen(true);
                  }}
                />
              )}
              {view === "categories" && (
                <Categories
                  catalog={catalog}
                  onAdd={() => openEditor({type: "category"})}
                  onEdit={(category) =>
                    openEditor({type: "category", category})
                  }
                  onDelete={(category) => {
                    setError("");
                    setDeletion({type: "category", category});
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>
      {catalog && editor?.type === "product" && (
        <ProductEditor
          product={editor.product}
          categories={catalog.categories}
          onClose={() => setEditor(null)}
          onSave={saveProduct}
          onDelete={deleteProduct}
          busy={busy}
          serverError={error}
        />
      )}
      {catalog && editor?.type === "category" && (
        <CategoryEditor
          category={editor.category}
          categories={catalog.categories}
          onClose={() => setEditor(null)}
          onSave={saveCategory}
          busy={busy}
          serverError={error}
        />
      )}
      {deletion && (
        <ConfirmDelete
          title={
            deletion.type === "product"
              ? "Удалить товар?"
              : "Удалить категорию?"
          }
          text={
            "«" +
            (deletion.product?.name || deletion.category) +
            "» будет удалено из каталога."
          }
          onClose={() => {
            setDeletion(null);
            setError("");
          }}
          onConfirm={confirmDelete}
          busy={busy}
          serverError={error}
        />
      )}
      {catalog && importOpen && (
        <ExcelImport
          catalog={catalog}
          onClose={() => {
            setImportOpen(false);
            setError("");
          }}
          onImport={importProducts}
          busy={busy}
          serverError={error}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          {toast}
        </div>
      )}
    </div>
  );
}
