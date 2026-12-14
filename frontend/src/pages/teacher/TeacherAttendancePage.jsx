import { useCallback, useMemo, useRef, useState } from "react";
import {
  useNavigate,
  useOutletContext,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import { groupAssignmentsByClass } from "../../utils/assignmentUtils";
import { getValidId } from "../../utils/id";
import {
  latestSchoolDay,
  todayInVietnam,
  validateAttendanceDate,
} from "../../utils/attendanceUtils";
import { getClassStudents } from "../../services/classroomService";
import {
  getClassAttendance,
} from "../../services/attendanceService";
import { useAcademicQuery } from "../../features/academic/useAcademicQuery";
import TeacherAttendanceView from "./TeacherAttendanceView";
import AttendanceEditorView from "./AttendanceEditorView";
import { useAttendanceActions } from "./useAttendanceActions";
import { useAttendanceLeaveGuard } from "./useAttendanceLeaveGuard";

async function loadAttendance({ classId, date }, { signal }) {
  const [roster, attendance] = await Promise.all([
    getClassStudents(classId, { signal }),
    getClassAttendance(classId, date, { signal }),
  ]);
  if (
    String(attendance.classId) !== classId ||
    attendance.date !== date ||
    !Array.isArray(attendance.items)
  )
    throw new Error("Phản hồi điểm danh không khớp lớp/ngày.");
  return { students: roster.items, attendance: attendance.items };
}

export default function TeacherAttendancePage() {
  const { assignments = [], selectedClass, onReload } = useOutletContext();
  const { user, logout } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const classes = useMemo(
    () =>
      groupAssignmentsByClass(assignments).filter((item) => item.isHomeroom),
    [assignments],
  );
  const requestedClassId = params.get("classId");
  const classId = requestedClassId !== null ? getValidId(requestedClassId) :
    (selectedClass?.isHomeroom ? selectedClass.classId : classes[0]?.classId) || "";
  const date = params.get("date") || latestSchoolDay();
  const selected = classes.find((item) => item.classId === classId);
  const [busy, setBusy] = useState(false);
  const [validation, setValidation] = useState("");
  const [dateDraft, setDateDraft] = useState({ context: date, value: date });
  const [logoutError, setLogoutError] = useState("");
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const discardRef = useRef(null);
  const logoutToLogin = useCallback(async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      setLogoutError(error.message || "Chưa đăng xuất được. Vui lòng thử lại.");
    }
  }, [logout, navigate]);
  const leaveGuard = useAttendanceLeaveGuard({
    dirtyRef, savingRef, discardRef, onLogout: logoutToLogin,
  });

  function selectContext(field, value) {
    if (savingRef.current) return;
    if (field === "date") {
      setDateDraft({ context: date, value });
      const error = validateAttendanceDate(value);
      if (error) {
        if (validation) setValidation(error);
        return;
      }
      setValidation("");
    }
    const next = new URLSearchParams(params);
    next.set("classId", field === "classId" ? value : classId);
    next.set("date", field === "date" ? value : date);
    next.delete("subjectId");
    leaveGuard.requestLeave(() => setParams(next));
  }
  function continueEditing() {
    setDateDraft({ context: date, value: date });
    leaveGuard.continueEditing();
  }
  function reloadAccess() {
    if (savingRef.current) return;
    discardRef.current?.();
    onReload();
    navigate("/teacher/classes");
  }
  return (
    <TeacherAttendanceView
      user={user}
      classes={classes}
      selected={selected}
      classId={classId}
      date={date}
      inputDate={dateDraft.context === date ? dateDraft.value : date}
      today={todayInVietnam()}
      busy={busy}
      validation={validation || validateAttendanceDate(date)}
      dateInvalid={Boolean(validateAttendanceDate(date))}
      logoutError={logoutError}
      onSelectContext={selectContext}
      onDateBlur={() => setValidation(validateAttendanceDate(
        dateDraft.context === date ? dateDraft.value : date,
      ))}
      onReload={onReload}
      onGoHome={() => navigate("/teacher/classes")}
      onSwitchAccount={() => leaveGuard.requestLeave(logoutToLogin)}
      isModalOpen={leaveGuard.isModalOpen}
      onContinue={continueEditing}
      onDiscard={leaveGuard.discardAndContinue}
      Editor={AttendanceEditorPage}
      editorProps={{
        classId,
        date,
        invalidDateFilter: Boolean(validateAttendanceDate(
          dateDraft.context === date ? dateDraft.value : date,
        )),
        onSavingChange: setBusy,
        dirtyRef,
        savingRef,
        discardRef,
        onAccessLost: reloadAccess,
        requestDiscard: () => leaveGuard.requestLeave(() => {}),
      }}
    />
  );
}

function AttendanceEditorPage(props) {
  const query = useAcademicQuery(loadAttendance, {
    classId: props.classId,
    date: props.date,
  });
  return (
    <AttendanceEditorView
      query={query}
      onAccessLost={props.onAccessLost}
      Editor={AttendanceEditorState}
      editorProps={props}
    />
  );
}

function AttendanceEditorState(props) {
  const actions = useAttendanceActions(props);
  return <AttendanceEditorView {...actions} />;
}
