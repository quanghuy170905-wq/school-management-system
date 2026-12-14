import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../app/AuthContext";
import { ATTENDANCE_STATUSES } from "../../constants/attendance";
import { attendanceMap, remainingAttendanceDrafts, validateAttendanceDate } from "../../utils/attendanceUtils";
import { getClassAttendance, saveClassAttendance } from "../../services/attendanceService";

export function useAttendanceActions({
  classId,
  date,
  invalidDateFilter,
  dirtyRef,
  savingRef,
  discardRef,
  onAccessLost,
  requestDiscard,
  onSavingChange,
  data,
}) {
  const { clearSession } = useAuth();
  const [baseline, setBaseline] = useState(() =>
    attendanceMap(data.attendance),
  );
  const [drafts, setDrafts] = useState({});
  const [busy, setLocalBusy] = useState(false);
  function setBusy(value) {
    setLocalBusy(value);
    onSavingChange(value);
  }
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);
  const [needsReconcile, setNeedsReconcile] = useState(false);
  const active = useRef(true);
  const getController = useRef(null);
  const pending = Object.keys(drafts).length;
  useEffect(() => {
    active.current = true;
    discardRef.current = () => {
      setDrafts({});
      setMessage("");
      setError(null);
      dirtyRef.current = false;
    };
    return () => {
      active.current = false;
      getController.current?.abort();
      dirtyRef.current = false;
      savingRef.current = false;
      discardRef.current = null;
    };
  }, [dirtyRef, savingRef, discardRef]);

  function edit(id, status) {
    const next = { ...drafts };
    if (status === (baseline[id] || "")) delete next[id];
    else next[id] = status;
    setDrafts(next);
    dirtyRef.current = Object.keys(next).length > 0;
    setError(null);
    setMessage("");
  }
  function fillUnrecorded() {
    const next = { ...drafts };
    for (const student of data.students)
      if (!(next[student.id] ?? baseline[student.id]))
        next[student.id] = "PRESENT";
    const remaining = remainingAttendanceDrafts(next, baseline);
    setDrafts(remaining);
    dirtyRef.current = Object.keys(remaining).length > 0;
    setError(null);
    setMessage("");
  }
  function handleError(err) {
    if (!active.current || err.name === "AbortError") return;
    if (err.code === "UNAUTHENTICATED" || err.status === 401) {
      clearSession();
      return;
    }
    setError(err);
    if (![400, 403, 404].includes(err.status)) setNeedsReconcile(true);
  }
  async function readLatest() {
    getController.current?.abort();
    const controller = new AbortController();
    getController.current = controller;
    const result = await getClassAttendance(classId, date, {
      signal: controller.signal,
    });
    if (
      String(result.classId) !== classId ||
      result.date !== date ||
      !Array.isArray(result.items)
    )
      throw new Error("Không xác nhận được dữ liệu đúng lớp/ngày.");
    return attendanceMap(result.items);
  }
  async function reconcile() {
    if (savingRef.current) return;
    savingRef.current = true;
    setBusy(true);
    try {
      const latest = await readLatest();
      if (!active.current) return;
      const remaining = remainingAttendanceDrafts(drafts, latest);
      setBaseline(latest);
      setDrafts(remaining);
      dirtyRef.current = Object.keys(remaining).length > 0;
      setNeedsReconcile(false);
      setError(null);
      setMessage(
        `Đã đối chiếu với máy chủ. Còn ${Object.keys(remaining).length} học sinh chưa lưu.`,
      );
    } catch (err) {
      handleError(err);
    } finally {
      savingRef.current = false;
      if (active.current) setBusy(false);
    }
  }
  async function save() {
    if (invalidDateFilter) return;
    if (savingRef.current || needsReconcile || !pending) return;
    if (validateAttendanceDate(date)) {
      setError({ status: 400, message: validateAttendanceDate(date) });
      return;
    }
    const ids = new Set(data.students.map((student) => String(student.id)));
    const items = Object.entries(drafts).map(([studentId, status]) => ({
      studentId,
      status,
    }));
    if (
      items.some(
        (item) =>
          !ids.has(item.studentId) ||
          !ATTENDANCE_STATUSES.includes(item.status),
      )
    ) {
      setError({
        status: 400,
        message:
          "Chọn trạng thái hợp lệ cho tất cả học sinh đã thay đổi. Không thể xóa điểm danh bằng ô trống.",
      });
      return;
    }
    savingRef.current = true;
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      const result = await saveClassAttendance(classId, { date, items });
      if (result.date !== date || result.updatedCount !== items.length)
        throw new Error(
          "Chưa xác nhận được kết quả lưu. Hãy đối chiếu trước khi gửi lại.",
        );
      const latest = await readLatest();
      if (!active.current) return;
      const remaining = remainingAttendanceDrafts(drafts, latest);
      setBaseline(latest);
      setDrafts(remaining);
      dirtyRef.current = Object.keys(remaining).length > 0;
      setMessage(`Đã lưu điểm danh ${result.updatedCount} học sinh.`);
      setNeedsReconcile(Object.keys(remaining).length > 0);
    } catch (err) {
      handleError(err);
    } finally {
      savingRef.current = false;
      if (active.current) setBusy(false);
    }
  }
  return {
    data, baseline, drafts, pending, busy, recordDate: date, invalidDateFilter,
    error, message, needsReconcile, onEdit: edit, onFillUnrecorded: fillUnrecorded,
    onDiscard: requestDiscard, onSave: save, onReconcile: reconcile, onAccessLost,
  };
}
