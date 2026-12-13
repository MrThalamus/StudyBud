import { useEffect, useState } from "react";
import { isCancel } from "axios";
import {
  createAdminTopic,
  deleteAdminTopic,
  getAdminRooms,
  getAdminTopics,
  importAdminTopics,
  updateAdminTopic,
} from "../../api/admin";
import { usePageParams } from "../../hooks/usePageParams";
import { getErrorMessages } from "../../utils/getErrorMessages";
import AdminPagination from "../../components/admin/AdminPagination";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import AdminFormModal from "../../components/admin/AdminFormModal";
import ImportModal from "../../components/admin/ImportModal";
import { UploadIcon } from "../../components/common/icons";
import type { AdminRoom, AdminTopic, AdminTopicInput } from "../../types";
import "./AdminPage.css";


interface TopicsResult {
  page: number | null; // which page this data belongs to
  pageSize: number | null; // ...and at which page size
  topics: AdminTopic[];
  total: number;
  errors: string[];
}

// The open form. id null = creating a new topic; a number = editing that topic
interface TopicForm {
  id: number | null;
  name: string;
  roomIds: number[]; // the rooms that should have this topic (the FULL list is sent)
  originalRoomIds: number[]; // the rooms that had it when the form opened
}

// The rooms to pick from, loaded when the form opens (the newest 100, A-Z)
interface RoomOptions {
  rooms: AdminRoom[];
  total: number;
  errors: string[];
}

const MAX_TOPICS_PER_ROOM = 5; // same limit as the backend

// Text for the delete dialog: say what happens to the topic's rooms
function deleteWarning(topic: AdminTopic): string {
  const rooms = topic.room_count;
  if (rooms === 0) {
    return `"${topic.name}" will be deleted. This cannot be undone.`;
  }
  const roomWord = rooms === 1 ? "room" : "rooms";
  let message = `"${topic.name}" will be deleted and removed from its ${rooms} ${roomWord}.`;

  // Only rooms that have no OTHER topic end up with none
  const left = topic.rooms_left_without_topic;
  if (left > 0) {
    const leftWord = left === 1 ? "room" : "rooms";
    message += ` ${left} ${leftWord} will have no topic left and will show "No topic" until their hosts add one.`;
  }
  return message;
}


export default function AdminTopics() {
  const { page, pageSize, goToPage, changePageSize } = usePageParams();

  const [result, setResult] = useState<TopicsResult>({
    page: null,
    pageSize: null,
    topics: [],
    total: 0,
    errors: [],
  });

  // The topic waiting for "Delete?" confirmation (null = no dialog)
  const [pendingDelete, setPendingDelete] = useState<AdminTopic | null>(null);
  // null = form closed
  const [form, setForm] = useState<TopicForm | null>(null);
  // null = the rooms are still loading
  const [roomOptions, setRoomOptions] = useState<RoomOptions | null>(null);
  const [roomSearch, setRoomSearch] = useState("");
  // Add 1 to fetch the current page again (after a delete)
  const [importOpen, setImportOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Still loading until the data we have matches the page AND size in the URL
  const loading = result.page !== page || result.pageSize !== pageSize;
  const totalPages = Math.max(1, Math.ceil(result.total / pageSize));

  useEffect(() => {
    const controller = new AbortController();

    getAdminTopics(page, pageSize, controller.signal)
      .then((data) =>
        setResult({
          page,
          pageSize,
          topics: data.results,
          total: data.count,
          errors: [],
        }),
      )
      .catch((err) => {
        if (isCancel(err)) return;
        setResult({
          page,
          pageSize,
          topics: [],
          total: 0,
          errors: getErrorMessages(err),
        });
      });

    return () => controller.abort();
  }, [page, pageSize, reloadKey]);

  async function loadRoomOptions() {
    setRoomOptions(null);
    try {
      const data = await getAdminRooms(1, 100);
      const rooms = [...data.results].sort((a, b) => a.name.localeCompare(b.name));
      setRoomOptions({ rooms, total: data.count, errors: [] });
    } catch (err) {
      setRoomOptions({ rooms: [], total: 0, errors: getErrorMessages(err) });
    }
  }

  // topic = null opens an empty form (create); a topic opens it filled (edit)
  function openForm(topic: AdminTopic | null) {
    setForm({
      id: topic?.id ?? null,
      name: topic?.name ?? "",
      roomIds: topic?.room_ids ?? [],
      originalRoomIds: topic?.room_ids ?? [],
    });
    setRoomSearch("");
    void loadRoomOptions();
  }

  // Tick or untick one room. Rooms that aren't in the list (beyond the first 100) are untouched
  function toggleRoom(id: number) {
    setForm(
      (current) =>
        current && {
          ...current,
          roomIds: current.roomIds.includes(id)
            ? current.roomIds.filter((roomId) => roomId !== id)
            : [...current.roomIds, id],
        },
    );
  }

  // Create or edit, depending on form.id. No try/catch: if it throws, the modal shows the error
  async function saveTopic() {
    if (!form) return;
    const data: AdminTopicInput = { name: form.name };
    // If the rooms never loaded, leave them out: sending nothing keeps the rooms as they are
    if (roomOptions && roomOptions.errors.length === 0) data.room_ids = form.roomIds;

    if (form.id === null) {
      await createAdminTopic(data);
      setForm(null);

      // Newest first: the new topic is at the top of page 1
      if (page === 1) {
        setReloadKey((key) => key + 1);
      } else {
        goToPage(1);
      }
    } else {
      await updateAdminTopic(form.id, data);
      setForm(null);
      setReloadKey((key) => key + 1); // a renamed topic keeps its place, so stay on this page
    }
  }

  async function deletePendingTopic() {
    if (!pendingDelete) return;
    await deleteAdminTopic(pendingDelete.id); // no try/catch: if it throws, the dialog shows the error
    setPendingDelete(null);

    // Deleted the only row on this page? The page is gone now, so go back one
    if (result.topics.length === 1 && page > 1) {
      goToPage(page - 1);
    } else {
      setReloadKey((key) => key + 1);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-header with-action">
        <div className="admin-page-title">
          <h1>Topics</h1>
          <p className="muted">Add, rename and remove topics.</p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setImportOpen(true)}
          >
            <UploadIcon />
            Import Topics
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openForm(null)}
          >
            + New topic
          </button>
        </div>
      </header>

      {loading && <p className="muted">Loading topics...</p>}

      {result.errors.map((msg) => (
        <p key={msg} className="admin-error">
          {msg}
        </p>
      ))}

      {!loading && result.errors.length === 0 && (
        <>
          <div className="card admin-table-card">
            {result.topics.length === 0 ? (
              <p className="admin-empty">No topics yet.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>SL</th>
                      <th>Topic</th>
                      <th className="admin-center">Rooms</th>
                      <th>Hosts</th>
                      <th className="admin-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.topics.map((topic, index) => (
                      <tr key={topic.id}>
                        <td className="admin-serial">
                          {(page - 1) * pageSize + index + 1}
                        </td>
                        <td>{topic.name}</td>
                        <td className="admin-center">{topic.room_count}</td>
                        <td>
                          {topic.host_names.length === 0 ? (
                            "—"
                          ) : (
                            <span
                              className="admin-clamp"
                              title={topic.host_names.join(", ")}
                            >
                              {topic.host_names
                                .map((name) => `@${name}`)
                                .join(", ")}
                            </span>
                          )}
                        </td>
                        <td className="admin-actions">
                          <div className="admin-actions-buttons">
                            <button
                              type="button"
                              className="btn btn-sm btn-soft-primary"
                              aria-label={`Edit ${topic.name}`}
                              onClick={() => openForm(topic)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-soft-danger"
                              aria-label={`Delete ${topic.name}`}
                              onClick={() => setPendingDelete(topic)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {result.total > 0 && (
            <AdminPagination
              page={page}
              totalPages={totalPages}
              total={result.total}
              label="topics"
              pageSize={pageSize}
              onPageChange={goToPage}
              onPageSizeChange={changePageSize}
            />
          )}
        </>
      )}
      {form && (
        <AdminFormModal
          title={form.id === null ? "New topic" : "Edit topic"}
          submitLabel={form.id === null ? "Create" : "Save"}
          busyLabel={form.id === null ? "Creating..." : "Saving..."}
          onSubmit={saveTopic}
          onCancel={() => setForm(null)}
        >
          <label className="admin-form-field">
            <span>Name</span>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={200}
              required
              autoFocus
            />
          </label>

          <div className="admin-form-field">
            <span>Rooms with this topic</span>
            {roomOptions === null ? (
              <p className="admin-form-hint">Loading rooms...</p>
            ) : roomOptions.errors.length > 0 ? (
              roomOptions.errors.map((msg) => (
                <p key={msg} className="admin-form-error">
                  {msg}
                </p>
              ))
            ) : (
              <>
                <input
                  className="input"
                  type="search"
                  value={roomSearch}
                  onChange={(e) => setRoomSearch(e.target.value)}
                  // Enter must not submit the whole form
                  onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                  placeholder="Search rooms"
                />
                <ul className="admin-room-picker">
                  {roomOptions.rooms
                    .filter((room) =>
                      room.name.toLowerCase().includes(roomSearch.trim().toLowerCase()),
                    )
                    .map((room) => {
                      const checked = form.roomIds.includes(room.id);
                      const hadIt = form.originalRoomIds.includes(room.id);
                      // Every room needs a topic: this is its only one, so it can't be removed
                      const locked = checked && hadIt && room.topic_names.length === 1;
                      // Already at the limit (and it doesn't have this topic yet)
                      const full =
                        !checked && !hadIt && room.topic_names.length >= MAX_TOPICS_PER_ROOM;
                      const note = locked
                        ? "(its only topic)"
                        : full
                          ? `(already has ${MAX_TOPICS_PER_ROOM} topics)`
                          : `(${room.topic_names.join(", ") || "no topic"})`;
                      return (
                        <li key={room.id}>
                          <label className="admin-form-check">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={locked || full}
                              onChange={() => toggleRoom(room.id)}
                            />
                            {room.name}
                            <span className="admin-form-hint">{note}</span>
                          </label>
                        </li>
                      );
                    })}
                </ul>
                {roomOptions.total > roomOptions.rooms.length && (
                  <p className="admin-form-hint">
                    Showing the newest {roomOptions.rooms.length} of {roomOptions.total} rooms.
                  </p>
                )}
              </>
            )}
          </div>
        </AdminFormModal>
      )}

      {importOpen && (
        <ImportModal
          title="Import topics"
          hint={
            <>
              A .txt or .xlsx file with one topic per line (.xlsx: first
              sheet, one topic per row). Line 1 is the header:{" "}
              <strong>name</strong>. Up to 500 topics. In a .txt file, put a
              name in double quotes if it contains a comma. Topics that already
              exist are reported and skipped.
            </>
          }
          sampleFileName="topics-import-sample.txt"
          importFile={importAdminTopics}
          onImported={() => setReloadKey((key) => key + 1)}
          onClose={() => setImportOpen(false)}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Delete topic?"
          message={deleteWarning(pendingDelete)}
          onConfirm={deletePendingTopic}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
