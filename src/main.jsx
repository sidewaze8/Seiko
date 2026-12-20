import React, {
  useState,
  useEffect,
  useMemo,
  useRef
} from "react";

import { createRoot } from "react-dom/client";

import {
  LayoutDashboard,
  ClipboardCheck,
  ListTodo,
  Plus,
  MapPinned,
  Settings,
  ChevronDown,
  ChevronRight,
  Search,
  Menu,
  X,
  Sun,
  Moon,
  Archive,
  Download,
  Upload,
  Undo2,
  Camera,
  Save,
  ShieldCheck,
  Wifi,
  WifiOff,
  FolderTree,
  FolderPlus,
  Pencil,
  MoveRight,
  Trash2
} from "lucide-react";

import "./style.css";

/* =========================================
   SEIKŌ v0.2
   FIELD MANAGEMENT PROTOTYPE
   ========================================= */

const ITEM_STORAGE = "seiko-prototype-v1";
const STRUCTURE_STORAGE = "seiko-project-structure-v2";
const PREFERENCES_STORAGE = "seiko-preferences-v2";

const STATUSES = [
  "Open",
  "In Progress",
  "Ready for Review",
  "Approved",
  "Reopened"
];

const CATEGORIES = [
  "Cable installation",
  "Termination",
  "Labeling",
  "Testing",
  "Cable management",
  "Equipment installation",
  "Pathway issues",
  "General deficiencies"
];

const USERS = ["Clancy", "Alex", "Jordan"];

const DEFAULT_STRUCTURE = {
  projects: [
    {
      id: "project-1",
      name: "North Campus Cabling",
      archived: false,
      buildings: [
        {
          id: "building-1",
          name: "Building A",
          floors: [
            { id: "floor-1", name: "Floor 1" },
            { id: "floor-2", name: "Floor 2" },
            { id: "floor-3", name: "Floor 3" }
          ]
        },
        {
          id: "building-2",
          name: "Building B",
          floors: [
            { id: "floor-4", name: "Floor 1" }
          ]
        }
      ]
    }
  ],
  lists: [
    {
      id: "list-1",
      name: "IDF / Rack Work",
      parentId: null,
      projectId: "project-1"
    },
    {
      id: "list-2",
      name: "Testing",
      parentId: null,
      projectId: "project-1"
    },
    {
      id: "list-3",
      name: "Pathways",
      parentId: null,
      projectId: "project-1"
    },
    {
      id: "list-4",
      name: "Outlets",
      parentId: null,
      projectId: "project-1"
    }
  ]
};

const DEFAULT_ITEMS = [
  {
    id: "SK-001",
    title: "Correct patch panel labels",
    description: "Panel A labels do not match the room schedule.",
    project: "North Campus Cabling",
    building: "Building A",
    floor: "Floor 1",
    room: "101",
    category: "Labeling",
    priority: "High",
    assignee: "Alex",
    creator: "Clancy",
    status: "Open",
    group: "IDF / Rack Work",
    attachments: [],
    history: [
      { text: "Created by Clancy", at: "Demo" }
    ]
  },
  {
    id: "SK-002",
    title: "Retest data outlet",
    description: "Retest drop 2A and record results.",
    project: "North Campus Cabling",
    building: "Building A",
    floor: "Floor 1",
    room: "102",
    category: "Testing",
    priority: "Normal",
    assignee: "Jordan",
    creator: "Clancy",
    status: "In Progress",
    group: "Testing",
    attachments: [],
    history: [
      { text: "Created by Clancy", at: "Demo" }
    ]
  },
  {
    id: "SK-003",
    title: "Dress cables above ceiling",
    description: "Bundle and secure loose cable runs.",
    project: "North Campus Cabling",
    building: "Building A",
    floor: "Floor 2",
    room: "214",
    category: "Cable management",
    priority: "Normal",
    assignee: "Alex",
    creator: "Alex",
    status: "Ready for Review",
    group: "Pathways",
    attachments: [],
    history: [
      { text: "Submitted for review", at: "Demo" }
    ]
  },
  {
    id: "SK-004",
    title: "Replace damaged keystone",
    description: "Replace damaged jack at workstation.",
    project: "North Campus Cabling",
    building: "Building B",
    floor: "Floor 1",
    room: "105",
    category: "Termination",
    priority: "Low",
    assignee: "Jordan",
    creator: "Jordan",
    status: "Approved",
    group: "Outlets",
    attachments: [],
    history: [
      { text: "Approved by Clancy", at: "Demo" }
    ]
  }
];

/* =========================================
   UTILITIES
   ========================================= */

function uid(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function timestamp() {
  return new Date().toLocaleString();
}

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function statusClass(status) {
  return status.toLowerCase().replaceAll(" ", "-");
}

function migrateItems(existing, structure) {
  return existing.map(item => {
    const project = structure.projects.find(
      p => p.id === item.projectId ||
      p.name === item.project
    );

    const building = project?.buildings.find(
      b => b.id === item.buildingId ||
      b.name === item.building
    );

    const floor = building?.floors.find(
      f => f.id === item.floorId ||
      f.name === item.floor
    );

    const list = structure.lists.find(
      l =>
        l.projectId === project?.id &&
        l.name === item.group
    );

    return {
      ...item,
      projectId: project?.id || item.projectId || "",
      buildingId: building?.id || item.buildingId || "",
      floorId: floor?.id || item.floorId || "",
      listId: item.listId ?? list?.id ?? null,
      attachments: item.attachments || [],
      history: item.history || []
    };
  });
}

/* =========================================
   APPLICATION
   ========================================= */

function App() {
  const [structure, setStructure] = useState(() =>
    readStorage(STRUCTURE_STORAGE, DEFAULT_STRUCTURE)
  );

  const [items, setItems] = useState(() => {
    const savedStructure = readStorage(
      STRUCTURE_STORAGE,
      DEFAULT_STRUCTURE
    );

    const savedItems = readStorage(
      ITEM_STORAGE,
      DEFAULT_ITEMS
    );

    return migrateItems(savedItems, savedStructure);
  });

  const [preferences, setPreferences] = useState(() =>
    readStorage(PREFERENCES_STORAGE, {
      activeProjectId: "project-1",
      activeBuildingId: "building-1",
      lastFloorByLocation: {}
    })
  );

  const [page, setPage] = useState("Dashboard");

  const [theme, setTheme] = useState(
    localStorage.getItem("seiko-theme") || "dark"
  );

  const [user, setUser] = useState("Clancy");
  const [role, setRole] = useState("Supervisor");

  const [activeItemId, setActiveItemId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [collapsed, setCollapsed] = useState({});
  const [selectedItems, setSelectedItems] = useState([]);

  const [mobileMenu, setMobileMenu] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [message, setMessage] = useState("");

  const [undoState, setUndoState] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    floorId: "",
    room: "",
    category: "General deficiencies",
    priority: "Normal",
    assignee: "Unassigned"
  });

  const uploadRef = useRef(null);
  const importRef = useRef(null);

  const supervisor = role === "Supervisor";

  const activeProject =
    structure.projects.find(
      p => p.id === preferences.activeProjectId
    ) || structure.projects[0];

  const activeBuilding =
    activeProject?.buildings.find(
      b => b.id === preferences.activeBuildingId
    ) || activeProject?.buildings[0];

  const activeItem = items.find(
    item => item.id === activeItemId
  );

  const projectItems = items.filter(
    item => item.projectId === activeProject?.id
  );

  const approvedCount = projectItems.filter(
    item => item.status === "Approved"
  ).length;

  const progress = projectItems.length
    ? Math.round(
        (approvedCount / projectItems.length) * 100
      )
    : 0;

  /* =========================================
     STORAGE
     ========================================= */

  useEffect(() => {
    try {
      localStorage.setItem(
        ITEM_STORAGE,
        JSON.stringify(items)
      );
    } catch {
      notify("Storage is full. Export a backup.");
    }
  }, [items]);

  useEffect(() => {
    localStorage.setItem(
      STRUCTURE_STORAGE,
      JSON.stringify(structure)
    );
  }, [structure]);

  useEffect(() => {
    localStorage.setItem(
      PREFERENCES_STORAGE,
      JSON.stringify(preferences)
    );
  }, [preferences]);

  useEffect(() => {
    localStorage.setItem("seiko-theme", theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const connect = () => setOnline(true);
    const disconnect = () => setOnline(false);

    window.addEventListener("online", connect);
    window.addEventListener("offline", disconnect);

    return () => {
      window.removeEventListener("online", connect);
      window.removeEventListener("offline", disconnect);
    };
  }, []);

  function notify(text) {
    setMessage(text);
    setTimeout(() => setMessage(""), 3500);
  }

  function saveItems(next, text) {
    setUndoState(items);
    setItems(next);
    notify(text);
  }

  function updateItem(id, patch, action) {
    const next = items.map(item => {
      if (item.id !== id) return item;

      return {
        ...item,
        ...patch,
        history: [
          {
            text: `${action} by ${user}`,
            at: timestamp()
          },
          ...item.history
        ]
      };
    });

    saveItems(next, action);
  }

  function canEdit(item) {
    return (
      supervisor ||
      item.creator === user ||
      item.assignee === user
    );
  }

  function navigate(destination) {
    setPage(destination);
    setActiveItemId(null);
    setMobileMenu(false);
    setSearch("");
    setStatusFilter("All");
  }

  /* =========================================
     PROJECT MANAGEMENT
     ========================================= */

  function createProject() {
    if (!supervisor) return;

    const name = prompt("New project name:");
    if (!name?.trim()) return;

    const project = {
      id: uid("project"),
      name: name.trim(),
      archived: false,
      buildings: []
    };

    setStructure(previous => ({
      ...previous,
      projects: [...previous.projects, project]
    }));

    setPreferences(previous => ({
      ...previous,
      activeProjectId: project.id,
      activeBuildingId: ""
    }));

    notify("Project created");
  }

  function renameProject(projectId) {
    if (!supervisor) return;

    const project = structure.projects.find(
      p => p.id === projectId
    );

    const name = prompt("Project name:", project?.name);
    if (!name?.trim()) return;

    setStructure(previous => ({
      ...previous,
      projects: previous.projects.map(p =>
        p.id === projectId
          ? { ...p, name: name.trim() }
          : p
      )
    }));
  }

  function createBuilding(projectId) {
    if (!supervisor) return;

    const name = prompt("Building name:");
    if (!name?.trim()) return;

    const building = {
      id: uid("building"),
      name: name.trim(),
      floors: []
    };

    setStructure(previous => ({
      ...previous,
      projects: previous.projects.map(project =>
        project.id === projectId
          ? {
              ...project,
              buildings: [
                ...project.buildings,
                building
              ]
            }
          : project
      )
    }));

    notify("Building created");
  }

  function renameBuilding(projectId, buildingId) {
    if (!supervisor) return;

    const project = structure.projects.find(
      p => p.id === projectId
    );

    const building = project?.buildings.find(
      b => b.id === buildingId
    );

    const name = prompt(
      "Building name:",
      building?.name
    );

    if (!name?.trim()) return;

    setStructure(previous => ({
      ...previous,
      projects: previous.projects.map(project =>
        project.id === projectId
          ? {
              ...project,
              buildings: project.buildings.map(b =>
                b.id === buildingId
                  ? { ...b, name: name.trim() }
                  : b
              )
            }
          : project
      )
    }));
  }

  function createFloor(projectId, buildingId) {
    if (!supervisor) return;

    const name = prompt("Floor name:");
    if (!name?.trim()) return;

    const floor = {
      id: uid("floor"),
      name: name.trim()
    };

    setStructure(previous => ({
      ...previous,
      projects: previous.projects.map(project =>
        project.id === projectId
          ? {
              ...project,
              buildings: project.buildings.map(building =>
                building.id === buildingId
                  ? {
                      ...building,
                      floors: [
                        ...building.floors,
                        floor
                      ]
                    }
                  : building
              )
            }
          : project
      )
    }));

    notify("Floor created");
  }

  function renameFloor(projectId, buildingId, floorId) {
    if (!supervisor) return;

    const building = structure.projects
      .find(p => p.id === projectId)
      ?.buildings.find(b => b.id === buildingId);

    const floor = building?.floors.find(
      f => f.id === floorId
    );

    const name = prompt("Floor name:", floor?.name);
    if (!name?.trim()) return;

    setStructure(previous => ({
      ...previous,
      projects: previous.projects.map(project =>
        project.id === projectId
          ? {
              ...project,
              buildings: project.buildings.map(building =>
                building.id === buildingId
                  ? {
                      ...building,
                      floors: building.floors.map(f =>
                        f.id === floorId
                          ? { ...f, name: name.trim() }
                          : f
                      )
                    }
                  : building
              )
            }
          : project
      )
    }));
  }

  function archiveProject(projectId) {
    if (!supervisor) return;

    setStructure(previous => ({
      ...previous,
      projects: previous.projects.map(project =>
        project.id === projectId
          ? {
              ...project,
              archived: !project.archived
            }
          : project
      )
    }));

    notify("Project archive status updated");
  }

  /* =========================================
     CUSTOM LIST MANAGEMENT
     ========================================= */

  function createList(parentId = null) {
    if (!supervisor || !activeProject) return;

    const name = prompt("New list name:");
    if (!name?.trim()) return;

    const list = {
      id: uid("list"),
      name: name.trim(),
      parentId,
      projectId: activeProject.id
    };

    setStructure(previous => ({
      ...previous,
      lists: [...previous.lists, list]
    }));

    notify("List created");
  }

  function renameList(listId) {
    if (!supervisor) return;

    const list = structure.lists.find(
      l => l.id === listId
    );

    const name = prompt("List name:", list?.name);
    if (!name?.trim()) return;

    setStructure(previous => ({
      ...previous,
      lists: previous.lists.map(l =>
        l.id === listId
          ? { ...l, name: name.trim() }
          : l
      )
    }));

    notify("List renamed");
  }

  function deleteList(listId) {
    if (!supervisor) return;

    const hasItems = items.some(
      item => item.listId === listId
    );

    const hasChildren = structure.lists.some(
      list => list.parentId === listId
    );

    if (hasItems || hasChildren) {
      notify("Move items and sublists before deleting.");
      return;
    }

    if (!confirm("Delete this empty list?")) return;

    setStructure(previous => ({
      ...previous,
      lists: previous.lists.filter(
        list => list.id !== listId
      )
    }));

    notify("List deleted");
  }

  function moveList(listId, destinationId) {
    if (!supervisor) return;

    if (listId === destinationId) {
      notify("A list cannot contain itself.");
      return;
    }

    const source = structure.lists.find(
      l => l.id === listId
    );

    const destination = structure.lists.find(
      l => l.id === destinationId
    );

    if (
      destination &&
      source?.projectId !== destination.projectId
    ) {
      notify("Lists must belong to the same project.");
      return;
    }

    let parent = destination;

    while (parent) {
      if (parent.id === listId) {
        notify("Circular nesting is not allowed.");
        return;
      }

      parent = structure.lists.find(
        l => l.id === parent.parentId
      );
    }

    setStructure(previous => ({
      ...previous,
      lists: previous.lists.map(list =>
        list.id === listId
          ? { ...list, parentId: destinationId }
          : list
      )
    }));

    notify("List moved");
  }

  /* =========================================
     PUNCH CREATION
     ========================================= */

  function newPunch() {
    if (!activeProject || !activeBuilding) {
      notify("Select a project and building first.");
      return;
    }

    const key =
      `${user}:${activeProject.id}:${activeBuilding.id}`;

    const rememberedFloor =
      preferences.lastFloorByLocation[key];

    setForm({
      title: "",
      description: "",
      floorId:
        rememberedFloor ||
        activeBuilding.floors[0]?.id ||
        "",
      room: "",
      category: "General deficiencies",
      priority: "Normal",
      assignee: "Unassigned"
    });

    setPage("Create Punch");
    setActiveItemId(null);
  }

  function createPunch() {
    if (!form.title.trim() || !form.room.trim()) {
      notify("Issue title and room are required.");
      return;
    }

    if (!form.floorId) {
      notify("Select a floor.");
      return;
    }

    const duplicate = items.some(item =>
      item.projectId === activeProject.id &&
      item.buildingId === activeBuilding.id &&
      item.floorId === form.floorId &&
      item.room.toLowerCase() ===
        form.room.trim().toLowerCase() &&
      item.title.toLowerCase() ===
        form.title.trim().toLowerCase() &&
      item.status !== "Approved"
    );

    if (
      duplicate &&
      !confirm("A similar punch item exists. Continue?")
    ) {
      return;
    }

    const nextNumber =
      Math.max(
        0,
        ...items.map(item =>
          Number(item.id.split("-")[1]) || 0
        )
      ) + 1;

    const floor = activeBuilding.floors.find(
      f => f.id === form.floorId
    );

    const item = {
      id: `SK-${String(nextNumber).padStart(3, "0")}`,
      title: form.title.trim(),
      description: form.description,
      projectId: activeProject.id,
      buildingId: activeBuilding.id,
      floorId: form.floorId,
      project: activeProject.name,
      building: activeBuilding.name,
      floor: floor?.name || "",
      room: form.room.trim(),
      category: form.category,
      priority: form.priority,
      assignee: form.assignee,
      creator: user,
      status: "Open",
      listId: null,
      attachments: [],
      history: [
        {
          text: `Created by ${user}`,
          at: timestamp()
        }
      ]
    };

    saveItems([item, ...items], "Punch created");

    const key =
      `${user}:${activeProject.id}:${activeBuilding.id}`;

    setPreferences(previous => ({
      ...previous,
      lastFloorByLocation: {
        ...previous.lastFloorByLocation,
        [key]: form.floorId
      }
    }));

    setPage("Punch Lists");
    setActiveItemId(item.id);
  }

  /* =========================================
     MOVING PUNCH ITEMS
     ========================================= */

  function movePunch(itemId, listId) {
    if (!supervisor) return;

    const destination = structure.lists.find(
      list => list.id === listId
    );

    if (
      destination &&
      destination.projectId !== activeProject.id
    ) {
      notify("Destination belongs to another project.");
      return;
    }

    const next = items.map(item => {
      if (item.id !== itemId) return item;

      return {
        ...item,
        listId,
        history: [
          {
            text: `Moved to ${
              destination?.name || "Unassigned"
            } by ${user}`,
            at: timestamp()
          },
          ...item.history
        ]
      };
    });

    saveItems(next, "Punch moved");
  }

  function moveSelected(listId) {
    if (!supervisor || !selectedItems.length) return;

    const destination = structure.lists.find(
      list => list.id === listId
    );

    if (
      destination &&
      destination.projectId !== activeProject.id
    ) {
      notify("Invalid destination.");
      return;
    }

    const next = items.map(item => {
      if (!selectedItems.includes(item.id)) return item;

      return {
        ...item,
        listId,
        history: [
          {
            text: `Bulk moved by ${user}`,
            at: timestamp()
          },
          ...item.history
        ]
      };
    });

    saveItems(next, `${selectedItems.length} items moved`);
    setSelectedItems([]);
  }

  function chooseMove(itemId) {
    const options = structure.lists.filter(
      list => list.projectId === activeProject.id
    );

    const choices = options
      .map((list, index) => `${index + 1}. ${list.name}`)
      .join("\n");

    const answer = prompt(
      `Move to which list?\n0. Unassigned\n${choices}`
    );

    if (answer === null) return;

    const index = Number(answer);

    if (!Number.isInteger(index) ||
        index < 0 ||
        index > options.length) {
      notify("Invalid selection.");
      return;
    }

    movePunch(
      itemId,
      index === 0 ? null : options[index - 1].id
    );
  }

  function chooseBulkMove() {
    const options = structure.lists.filter(
      list => list.projectId === activeProject.id
    );

    const choices = options
      .map((list, index) => `${index + 1}. ${list.name}`)
      .join("\n");

    const answer = prompt(
      `Move selected items:\n0. Unassigned\n${choices}`
    );

    if (answer === null) return;

    const index = Number(answer);

    if (!Number.isInteger(index) ||
        index < 0 ||
        index > options.length) {
      notify("Invalid selection.");
      return;
    }

    moveSelected(
      index === 0 ? null : options[index - 1].id
    );
  }

  function toggleSelection(itemId) {
    setSelectedItems(previous =>
      previous.includes(itemId)
        ? previous.filter(id => id !== itemId)
        : [...previous, itemId]
    );
  }

  /* =========================================
     FILE ATTACHMENTS
     ========================================= */

  function attachFile(event) {
    const file = event.target.files?.[0];

    if (!file || !activeItem) return;

    if (file.size > 1200000) {
      notify("Choose a file smaller than 1.2 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      updateItem(
        activeItem.id,
        {
          attachments: [
            ...activeItem.attachments,
            {
              name: file.name,
              url: reader.result
            }
          ]
        },
        `Attached ${file.name}`
      );
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  }

  /* =========================================
     LIST DISPLAY
     ========================================= */

  const visibleItems = useMemo(() => {
    return projectItems.filter(item => {
      if (
        statusFilter !== "All" &&
        item.status !== statusFilter
      ) {
        return false;
      }

      if (
        page === "My Tasks" &&
        item.assignee !== user
      ) {
        return false;
      }

      const text = [
        item.id,
        item.title,
        item.room,
        item.category,
        item.assignee
      ].join(" ").toLowerCase();

      return text.includes(search.toLowerCase());
    });
  }, [
    items,
    page,
    user,
    search,
    statusFilter,
    preferences.activeProjectId
  ]);

  function toggleCollapse(id) {
    setCollapsed(previous => ({
      ...previous,
      [id]: !previous[id]
    }));
  }

  function renderPunch(item) {
    return (
      <div
        key={item.id}
        className="task-row"
        draggable={supervisor}
        onDragStart={event => {
          event.dataTransfer.setData(
            "text/plain",
            item.id
          );
        }}
      >
        {supervisor && (
          <input
            type="checkbox"
            style={{ width: 18 }}
            checked={selectedItems.includes(item.id)}
            onChange={() => toggleSelection(item.id)}
          />
        )}

        <button
          className="task-main"
          style={{
            background: "none",
            border: 0,
            color: "inherit",
            textAlign: "left",
            cursor: "pointer"
          }}
          onClick={() => setActiveItemId(item.id)}
        >
          <b>{item.title}</b>
          <small>
            {item.id} · Room {item.room} · {item.assignee}
          </small>
        </button>

        <span className={`badge ${statusClass(item.status)}`}>
          {item.status}
        </span>

        {supervisor && (
          <button
            className="icon-btn"
            title="Move punch"
            onClick={() => chooseMove(item.id)}
          >
            <MoveRight size={17} />
          </button>
        )}
      </div>
    );
  }

  function renderCustomList(list, rows) {
    const children = structure.lists.filter(
      child => child.parentId === list.id
    );

    const ownItems = rows.filter(
      item => item.listId === list.id
    );

    const expanded = !collapsed[list.id];

    return (
      <div key={list.id} className="tree-level">
        <div
          className="tree-head"
          onDragOver={event => {
            if (supervisor) event.preventDefault();
          }}
          onDrop={event => {
            event.preventDefault();

            if (!supervisor) return;

            const itemId =
              event.dataTransfer.getData("text/plain");

            const item = items.find(i => i.id === itemId);

            if (item && item.projectId === list.projectId) {
              movePunch(itemId, list.id);
            }
          }}
        >
          <button
            className="icon-btn"
            onClick={() => toggleCollapse(list.id)}
          >
            {expanded
              ? <ChevronDown size={17} />
              : <ChevronRight size={17} />}
          </button>

          <span style={{ flex: 1 }}>{list.name}</span>

          {supervisor && (
            <>
              <button
                className="icon-btn"
                title="Add sublist"
                onClick={() => createList(list.id)}
              >
                <Plus size={16} />
              </button>

              <button
                className="icon-btn"
                title="Rename list"
                onClick={() => renameList(list.id)}
              >
                <Pencil size={15} />
              </button>

              <button
                className="icon-btn"
                title="Move list"
                onClick={() => {
                  const options = structure.lists.filter(
                    l =>
                      l.projectId === list.projectId &&
                      l.id !== list.id
                  );

                  const answer = prompt(
                    "Enter parent list number, or 0 for root:\n" +
                    "0. Root\n" +
                    options.map(
                      (l, i) => `${i + 1}. ${l.name}`
                    ).join("\n")
                  );

                  if (answer === null) return;

                  const index = Number(answer);

                  if (
                    !Number.isInteger(index) ||
                    index < 0 ||
                    index > options.length
                  ) {
                    notify("Invalid selection");
                    return;
                  }

                  moveList(
                    list.id,
                    index === 0
                      ? null
                      : options[index - 1].id
                  );
                }}
              >
                <MoveRight size={15} />
              </button>

              <button
                className="icon-btn"
                title="Delete empty list"
                onClick={() => deleteList(list.id)}
              >
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>

        {expanded && (
          <div style={{ paddingLeft: 16 }}>
            {children.map(child =>
              renderCustomList(child, rows)
            )}

            {ownItems.map(renderPunch)}
          </div>
        )}
      </div>
    );
  }

  function renderLocationTree() {
    if (!activeProject) {
      return <div className="empty">No project selected.</div>;
    }

    return activeProject.buildings.map(building => {
      const buildingItems = visibleItems.filter(
        item => item.buildingId === building.id
      );

      return (
        <div key={building.id} className="tree-level">
          <button
            className="tree-head"
            onClick={() => toggleCollapse(building.id)}
          >
            {collapsed[building.id]
              ? <ChevronRight size={17} />
              : <ChevronDown size={17} />}

            {building.name}
          </button>

          {!collapsed[building.id] &&
            building.floors.map(floor => {
              const floorItems = buildingItems.filter(
                item => item.floorId === floor.id
              );

              const rooms = [
                ...new Set(
                  floorItems.map(item => item.room)
                )
              ];

              return (
                <div
                  key={floor.id}
                  className="tree-level"
                >
                  <button
                    className="tree-head"
                    onClick={() =>
                      toggleCollapse(floor.id)
                    }
                  >
                    {collapsed[floor.id]
                      ? <ChevronRight size={17} />
                      : <ChevronDown size={17} />}

                    {floor.name}

                    <span className="count">
                      {floorItems.length} items
                    </span>
                  </button>

                  {!collapsed[floor.id] &&
                    rooms.map(room => {
                      const roomItems = floorItems.filter(
                        item => item.room === room
                      );

                      return (
                        <div
                          key={`${floor.id}-${room}`}
                          className="tree-level"
                        >
                          <button
                            className="tree-head"
                            onClick={() =>
                              toggleCollapse(
                                `${floor.id}-${room}`
                              )
                            }
                          >
                            {collapsed[
                              `${floor.id}-${room}`
                            ]
                              ? <ChevronRight size={17} />
                              : <ChevronDown size={17} />}

                            Room {room}
                          </button>

                          {!collapsed[
                            `${floor.id}-${room}`
                          ] && roomItems.map(renderPunch)}
                        </div>
                      );
                    })}
                </div>
              );
            })}
        </div>
      );
    });
  }

  /* =========================================
     BACKUP
     ========================================= */

  function exportBackup() {
    const backup = {
      version: "0.2",
      items,
      structure,
      preferences
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "seiko-v02-backup.json";
    link.click();

    URL.revokeObjectURL(url);
  }

  async function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = JSON.parse(await file.text());

      const importedItems = Array.isArray(data)
        ? data
        : data.items;

      if (
        !Array.isArray(importedItems) ||
        !importedItems.every(
          item => item.id && item.title && item.status
        )
      ) {
        throw new Error("Invalid backup");
      }

      if (!confirm("Replace current local data?")) {
        return;
      }

      const importedStructure =
        data.structure || structure;

      setStructure(importedStructure);

      setItems(
        migrateItems(importedItems, importedStructure)
      );

      if (data.preferences) {
        setPreferences(data.preferences);
      }

      notify("Backup imported");
    } catch {
      notify("Unable to import backup");
    }

    event.target.value = "";
  }

  /* =========================================
     NAVIGATION
     ========================================= */

  const navigation = [
    ["Dashboard", LayoutDashboard],
    ["My Tasks", ClipboardCheck],
    ["Punch Lists", ListTodo],
    ["Floor Plans", MapPinned],
    ["Administration", Settings]
  ];

  if (supervisor) {
    navigation.splice(
      3,
      0,
      ["Manage Projects", FolderTree]
    );
  }

  /* =========================================
     INTERFACE
     ========================================= */

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside
        className={
          "sidebar " + (mobileMenu ? "show" : "")
        }
      >
        <div className="brand">
          <div className="brand-icon">誠</div>

          <div>
            <strong>SEIKŌ</strong>
            <small>FIELD MANAGEMENT</small>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>
        </div>

        <div className="project-chip">
          <span className="live-dot" />
          {activeProject?.name || "NO PROJECT"}
          <small>ACTIVE WORKSPACE</small>
        </div>

        <div className="nav">
          {navigation.map(([name, Icon]) => (
            <button
              key={name}
              className={
                page === name ? "selected" : ""
              }
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              {name}
            </button>
          ))}
        </div>

        <div className="side-bottom">
          <div className="account">
            <div className="avatar">
              {user[0]}
            </div>

            <div>
              <b>{user}</b>
              <small>{role} · Demo mode</small>
            </div>
          </div>

          <div className="sync">
            {online
              ? <Wifi size={15} />
              : <WifiOff size={15} />}

            {online
              ? "Saved locally"
              : "Offline · local storage"}
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main>
        <header className="topbar">
          <button
            className="icon-btn hamburger"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>

          <div className="crumb">
            SEIKŌ <span>/</span> {page}
          </div>

          <div className="top-actions">
            <span className="prototype-pill">
              PROTOTYPE v0.2
            </span>

            <button
              className="icon-btn"
              onClick={() =>
                setTheme(
                  theme === "dark" ? "light" : "dark"
                )
              }
            >
              {theme === "dark"
                ? <Sun size={19} />
                : <Moon size={19} />}
            </button>

            <button
              className="btn primary small"
              onClick={newPunch}
            >
              <Plus size={17} />
              New Punch
            </button>
          </div>
        </header>

        <div className="content">

          {/* DASHBOARD */}

          {page === "Dashboard" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    FIELD OPERATIONS / OVERVIEW
                  </div>

                  <h1>Good to see you, {user}.</h1>

                  <p>
                    {activeProject?.name ||
                      "Select a project"}
                  </p>
                </div>

                <button
                  className="btn primary"
                  onClick={newPunch}
                >
                  <Plus size={18} />
                  Create Punch
                </button>
              </div>

              <div className="stats">
                {[
                  ["TOTAL ITEMS", projectItems.length],
                  [
                    "OPEN",
                    projectItems.filter(
                      i =>
                        i.status === "Open" ||
                        i.status === "Reopened"
                    ).length
                  ],
                  [
                    "AWAITING APPROVAL",
                    projectItems.filter(
                      i => i.status === "Ready for Review"
                    ).length
                  ],
                  ["APPROVED", approvedCount]
                ].map(([label, value]) => (
                  <div className="stat" key={label}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>

              <div className="dashboard-grid">
                <section className="panel">
                  <h2>Project progress</h2>

                  <div className="progress">
                    <div
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <p className="muted">
                    {progress}% approved
                  </p>
                </section>

                <section className="panel">
                  <h2>Today's missions</h2>

                  {projectItems
                    .filter(
                      item =>
                        item.assignee === user &&
                        item.status !== "Approved"
                    )
                    .map(item => (
                      <button
                        key={item.id}
                        className="mission"
                        onClick={() =>
                          setActiveItemId(item.id)
                        }
                      >
                        <span>{item.title}</span>
                        <ChevronRight size={16} />
                      </button>
                    ))}
                </section>
              </div>
            </>
          )}

          {/* PUNCH LISTS */}

          {(page === "Punch Lists" ||
            page === "My Tasks") && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    FIELD OPERATIONS
                  </div>

                  <h1>{page}</h1>

                  <p>
                    Location-based and customizable
                    punch organization.
                  </p>
                </div>
              </div>

              <section className="panel">
                <div className="filters">
                  <div className="search">
                    <Search size={18} />

                    <input
                      placeholder="Search punch items..."
                      value={search}
                      onChange={event =>
                        setSearch(event.target.value)
                      }
                    />
                  </div>

                  <select
                    value={statusFilter}
                    onChange={event =>
                      setStatusFilter(event.target.value)
                    }
                  >
                    {["All", ...STATUSES].map(status => (
                      <option key={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                {supervisor && selectedItems.length > 0 && (
                  <div className="notice">
                    {selectedItems.length} selected

                    <button
                      className="btn primary"
                      onClick={chooseBulkMove}
                    >
                      <MoveRight size={16} />
                      Move Selected
                    </button>

                    <button
                      className="btn outline"
                      onClick={() => setSelectedItems([])}
                    >
                      Clear
                    </button>
                  </div>
                )}

                <h2>Locations</h2>

                <div className="tree">
                  {renderLocationTree()}
                </div>

                <h2 style={{ marginTop: 30 }}>
                  Custom Lists
                </h2>

                {supervisor && (
                  <button
                    className="btn outline"
                    onClick={() => createList()}
                  >
                    <FolderPlus size={17} />
                    Add List
                  </button>
                )}

                <div className="tree">
                  {structure.lists
                    .filter(
                      list =>
                        list.projectId === activeProject?.id &&
                        list.parentId === null
                    )
                    .map(list =>
                      renderCustomList(
                        list,
                        visibleItems
                      )
                    )}
                </div>

                <h3>Unassigned to custom lists</h3>

                {visibleItems
                  .filter(item => !item.listId)
                  .map(renderPunch)}
              </section>
            </>
          )}

          {/* CREATE PUNCH */}

          {page === "Create Punch" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    FIELD OPERATIONS / NEW ITEM
                  </div>

                  <h1>Create Punch Item</h1>

                  <p>
                    {activeProject?.name} /
                    {" "}{activeBuilding?.name}
                  </p>
                </div>
              </div>

              <section className="panel form-panel">
                <div className="form-grid">

                  <label className="wide">
                    Issue Title *

                    <input
                      autoFocus
                      value={form.title}
                      onChange={event =>
                        setForm({
                          ...form,
                          title: event.target.value
                        })
                      }
                      placeholder="Describe the issue"
                    />
                  </label>

                  <label>
                    Floor *

                    <select
                      value={form.floorId}
                      onChange={event =>
                        setForm({
                          ...form,
                          floorId: event.target.value
                        })
                      }
                    >
                      {activeBuilding?.floors.map(floor => (
                        <option
                          key={floor.id}
                          value={floor.id}
                        >
                          {floor.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Room *

                    <input
                      value={form.room}
                      onChange={event =>
                        setForm({
                          ...form,
                          room: event.target.value
                        })
                      }
                      placeholder="e.g. 214"
                    />
                  </label>

                  <label className="wide">
                    Description

                    <textarea
                      rows="3"
                      value={form.description}
                      onChange={event =>
                        setForm({
                          ...form,
                          description: event.target.value
                        })
                      }
                    />
                  </label>

                  <label>
                    Category

                    <select
                      value={form.category}
                      onChange={event =>
                        setForm({
                          ...form,
                          category: event.target.value
                        })
                      }
                    >
                      {CATEGORIES.map(category => (
                        <option key={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Priority

                    <select
                      value={form.priority}
                      onChange={event =>
                        setForm({
                          ...form,
                          priority: event.target.value
                        })
                      }
                    >
                      {[
                        "Low",
                        "Normal",
                        "High",
                        "Critical"
                      ].map(priority => (
                        <option key={priority}>
                          {priority}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Assign To

                    <select
                      value={form.assignee}
                      onChange={event =>
                        setForm({
                          ...form,
                          assignee: event.target.value
                        })
                      }
                    >
                      {["Unassigned", ...USERS].map(name => (
                        <option key={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="form-actions">
                  <button
                    className="btn outline"
                    onClick={() =>
                      navigate("Punch Lists")
                    }
                  >
                    Cancel
                  </button>

                  <button
                    className="btn primary"
                    onClick={createPunch}
                  >
                    <Save size={17} />
                    Create Punch
                  </button>
                </div>
              </section>
            </>
          )}

          {/* PROJECT MANAGEMENT */}

          {page === "Manage Projects" && supervisor && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    ADMINISTRATION / STRUCTURE
                  </div>

                  <h1>Manage Projects</h1>

                  <p>
                    Configure projects, buildings,
                    floors, and lists.
                  </p>
                </div>

                <button
                  className="btn primary"
                  onClick={createProject}
                >
                  <Plus size={17} />
                  New Project
                </button>
              </div>

              {structure.projects.map(project => (
                <section
                  className="panel"
                  key={project.id}
                >
                  <div className="section-title">
                    <h2>
                      {project.name}
                      {project.archived && " (Archived)"}
                    </h2>

                    <div className="stack">
                      <button
                        className="btn outline"
                        onClick={() =>
                          renameProject(project.id)
                        }
                      >
                        Rename
                      </button>

                      <button
                        className="btn outline"
                        onClick={() =>
                          archiveProject(project.id)
                        }
                      >
                        <Archive size={16} />
                        {project.archived
                          ? "Restore"
                          : "Archive"}
                      </button>
                    </div>
                  </div>

                  <button
                    className="btn outline"
                    onClick={() =>
                      createBuilding(project.id)
                    }
                  >
                    <Plus size={16} />
                    Add Building
                  </button>

                  {project.buildings.map(building => (
                    <div
                      key={building.id}
                      className="notice"
                      style={{
                        display: "block",
                        marginTop: 15
                      }}
                    >
                      <div className="section-title">
                        <h3>{building.name}</h3>

                        <button
                          className="btn outline"
                          onClick={() =>
                            renameBuilding(
                              project.id,
                              building.id
                            )
                          }
                        >
                          Rename
                        </button>
                      </div>

                      {building.floors.map(floor => (
                        <div
                          key={floor.id}
                          className="mission"
                        >
                          <span style={{ flex: 1 }}>
                            {floor.name}
                          </span>

                          <button
                            className="btn outline"
                            onClick={() =>
                              renameFloor(
                                project.id,
                                building.id,
                                floor.id
                              )
                            }
                          >
                            Edit
                          </button>
                        </div>
                      ))}

                      <button
                        className="btn outline"
                        onClick={() =>
                          createFloor(
                            project.id,
                            building.id
                          )
                        }
                      >
                        <Plus size={16} />
                        Add Floor
                      </button>
                    </div>
                  ))}
                </section>
              ))}

              <section className="panel">
                <h2>Active Workspace</h2>

                <label>
                  Project

                  <select
                    value={activeProject?.id || ""}
                    onChange={event => {
                      const project =
                        structure.projects.find(
                          p => p.id === event.target.value
                        );

                      setPreferences(previous => ({
                        ...previous,
                        activeProjectId: project.id,
                        activeBuildingId:
                          project.buildings[0]?.id || ""
                      }));
                    }}
                  >
                    {structure.projects.map(project => (
                      <option
                        key={project.id}
                        value={project.id}
                      >
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Building

                  <select
                    value={activeBuilding?.id || ""}
                    onChange={event =>
                      setPreferences(previous => ({
                        ...previous,
                        activeBuildingId:
                          event.target.value
                      }))
                    }
                  >
                    {activeProject?.buildings.map(
                      building => (
                        <option
                          key={building.id}
                          value={building.id}
                        >
                          {building.name}
                        </option>
                      )
                    )}
                  </select>
                </label>
              </section>
            </>
          )}

          {/* FLOOR PLANS */}

          {page === "Floor Plans" && (
            <section className="panel placeholder">
              <MapPinned size={46} />

              <h2>Interactive Floor Plans</h2>

              <p>
                The location structure is ready for
                future floor-plan markers and linked
                punch items.
              </p>
            </section>
          )}

          {/* ADMINISTRATION */}

          {page === "Administration" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    SYSTEM / SETTINGS
                  </div>

                  <h1>Administration</h1>
                </div>
              </div>

              <div className="dashboard-grid">
                <section className="panel">
                  <h2>Preview User</h2>

                  <p className="muted">
                    Demo role switching only.
                  </p>

                  <label>
                    User

                    <select
                      value={user}
                      onChange={event => {
                        const name = event.target.value;

                        setUser(name);

                        setRole(
                          name === "Clancy"
                            ? "Supervisor"
                            : "Technician"
                        );
                      }}
                    >
                      {USERS.map(name => (
                        <option key={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="notice">
                    <ShieldCheck size={18} />

                    Supervisor approval required.
                  </div>
                </section>

                <section className="panel">
                  <h2>Backup & Restore</h2>

                  <p className="muted">
                    Data is stored in this browser.
                  </p>

                  <div className="stack">
                    <button
                      className="btn outline"
                      onClick={exportBackup}
                    >
                      <Download size={17} />
                      Export Backup
                    </button>

                    <button
                      className="btn outline"
                      onClick={() =>
                        importRef.current?.click()
                      }
                    >
                      <Upload size={17} />
                      Import Backup
                    </button>

                    <input
                      ref={importRef}
                      type="file"
                      accept=".json"
                      hidden
                      onChange={importBackup}
                    />
                  </div>
                </section>
              </div>
            </>
          )}

        </div>
      </main>

      {/* PUNCH DETAILS */}

      {activeItem && (
        <div
          className="overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setActiveItemId(null);
            }
          }}
        >
          <div className="drawer">
            <div className="drawer-top">
              <div>
                <span className="eyebrow">
                  PUNCH ITEM / {activeItem.id}
                </span>

                <h2>{activeItem.title}</h2>
              </div>

              <button
                className="icon-btn"
                onClick={() => setActiveItemId(null)}
              >
                <X />
              </button>
            </div>

            <div className="drawer-body">
              <div className="drawer-badges">
                <span
                  className={
                    "badge " +
                    statusClass(activeItem.status)
                  }
                >
                  {activeItem.status}
                </span>

                <span className="badge neutral">
                  {activeItem.priority}
                </span>
              </div>

              <p>{activeItem.description}</p>

              <div className="detail-grid">
                {[
                  ["Room", activeItem.room],
                  ["Floor", activeItem.floor],
                  ["Building", activeItem.building],
                  ["Assigned", activeItem.assignee],
                  ["Category", activeItem.category],
                  ["Created by", activeItem.creator]
                ].map(([label, value]) => (
                  <div key={label}>
                    <small>{label}</small>
                    <b>{value}</b>
                  </div>
                ))}
              </div>

              <h3>Workflow</h3>

              <div className="action-grid">
                {canEdit(activeItem) &&
                  ["Open", "Reopened"].includes(
                    activeItem.status
                  ) && (
                    <button
                      className="btn outline"
                      onClick={() =>
                        updateItem(
                          activeItem.id,
                          { status: "In Progress" },
                          "Started work"
                        )
                      }
                    >
                      Start Work
                    </button>
                  )}

                {canEdit(activeItem) &&
                  activeItem.status === "In Progress" && (
                    <button
                      className="btn primary"
                      onClick={() =>
                        updateItem(
                          activeItem.id,
                          {
                            status: "Ready for Review"
                          },
                          "Submitted for review"
                        )
                      }
                    >
                      Submit for Review
                    </button>
                  )}

                {supervisor &&
                  activeItem.status ===
                    "Ready for Review" && (
                    <>
                      <button
                        className="btn primary"
                        onClick={() =>
                          updateItem(
                            activeItem.id,
                            { status: "Approved" },
                            "Approved"
                          )
                        }
                      >
                        Approve
                      </button>

                      <button
                        className="btn outline"
                        onClick={() =>
                          updateItem(
                            activeItem.id,
                            { status: "Reopened" },
                            "Reopened"
                          )
                        }
                      >
                        Reopen
                      </button>
                    </>
                  )}

                {supervisor && (
                  <button
                    className="btn outline"
                    onClick={() =>
                      chooseMove(activeItem.id)
                    }
                  >
                    <MoveRight size={17} />
                    Move to List
                  </button>
                )}
              </div>

              {canEdit(activeItem) && (
                <>
                  <h3>Assignment</h3>

                  <select
                    value={activeItem.assignee}
                    onChange={event =>
                      updateItem(
                        activeItem.id,
                        {
                          assignee: event.target.value
                        },
                        "Updated assignment"
                      )
                    }
                  >
                    {["Unassigned", ...USERS].map(
                      name => (
                        <option key={name}>
                          {name}
                        </option>
                      )
                    )}
                  </select>
                </>
              )}

              <h3>Attachments</h3>

              {activeItem.attachments.map(
                (attachment, index) => (
                  <a
                    key={index}
                    className="attachment"
                    href={attachment.url}
                    download={attachment.name}
                  >
                    📎 {attachment.name}
                  </a>
                )
              )}

              {canEdit(activeItem) && (
                <>
                  <button
                    className="btn outline"
                    onClick={() =>
                      uploadRef.current?.click()
                    }
                  >
                    <Camera size={17} />
                    Add Photo / File
                  </button>

                  <input
                    ref={uploadRef}
                    type="file"
                    accept="image/*,.pdf"
                    hidden
                    onChange={attachFile}
                  />
                </>
              )}

              <h3>Activity Timeline</h3>

              <div className="timeline">
                {activeItem.history.map(
                  (entry, index) => (
                    <div key={index}>
                      <span className="timeline-dot" />

                      <div>
                        <b>{entry.text}</b>
                        <small>{entry.at}</small>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNDO */}

      {undoState && (
        <button
          className="undo"
          onClick={() => {
            setItems(undoState);
            setUndoState(null);
            notify("Previous change restored");
          }}
        >
          <Undo2 size={16} />
          Undo Last Change
        </button>
      )}

      {/* NOTIFICATIONS */}

      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </div>
  );
}

createRoot(
  document.getElementById("root")
).render(<App />);
