import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Todo,
  addTodo,
  deleteTodo,
  getTodos,
  initDB,
  updateTodo,
} from "../services/todoService";

export default function TodoList() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // State: Status Checklist saat Input (0/1)
  const [inputDone, setInputDone] = useState(0);

  // State: Filter Data
  const [filter, setFilter] = useState<'ALL' | 'DONE' | 'PENDING'>('ALL');

  // State: Loading Indicator
  const [isLoading, setIsLoading] = useState(false); // <--- 2. Tambah State Loading

  // State: Toggle Menu Filter
  const [showFilter, setShowFilter] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await initDB();
        await reload();
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  async function reload() {
    const data = await getTodos();
    setTodos(data);
  }
  async function changeFilter(newFilter: 'ALL' | 'DONE' | 'PENDING') {
    if (filter === newFilter) return;

    setFilter(newFilter);
    setIsLoading(true); 
    setShowFilter(false); 
    await reload();

    setTimeout(() => {
        setIsLoading(false); 
    }, 500);
  }

  async function handleAddOrUpdate() {
    if (!text.trim()) return;
    try {
      let finalFinishedAt: string | null = null;
      
      if (inputDone === 1) {
         const oldItem = todos.find(t => t.id === editingId);
         if (editingId && oldItem?.finished_at) {
             finalFinishedAt = oldItem.finished_at;
         } else {
             finalFinishedAt = new Date().toISOString();
         }
      }

      if (editingId) {
        await updateTodo(editingId, { 
            text: text.trim(),
            done: inputDone,
            finished_at: finalFinishedAt
        });
        setEditingId(null);
      } else {
        await addTodo(text.trim(), inputDone, finalFinishedAt);
      }
      
      setText("");
      setInputDone(0); 
      await reload();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleToggle(item: Todo) {
    try {
      const isDone = item.done ? 0 : 1;
      const finishedAt = isDone ? new Date().toISOString() : null;
      
      await updateTodo(item.id!, { 
          done: isDone,
          finished_at: finishedAt 
      });
      await reload();
    } catch (e) {
      console.error(e);
    }
  }

  function startEdit(item: Todo) {
    setEditingId(item.id ?? null);
    setText(item.text);
    setInputDone(item.done);
  }

  function confirmDelete(item: Todo) {
    Alert.alert("Hapus Todo", "Yakin ingin menghapus?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteTodo(item.id!);
            if (editingId === item.id) {
                setEditingId(null);
                setText("");
                setInputDone(0);
            }
            await reload();
          } catch (e) {
            console.error(e);
          }
        },
      },
    ]);
  }

  function formatDate(isoString: string) {
    if (!isoString) return "";
    const date = new Date(isoString);
    return `${date.getDate()}/${date.getMonth() + 1} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  const filteredTodos = todos.filter((item) => {
    if (filter === 'DONE') return item.done === 1;
    if (filter === 'PENDING') return item.done === 0;
    return true; // ALL
  });

  function renderItem({ item }: { item: Todo }) {
    return (
      <View style={styles.itemRow}>
        <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={[styles.itemText, item.done ? styles.doneText : null]}>
                {item.text}
            </Text>
            {item.done === 1 && item.finished_at && (
                <Text style={{ fontSize: 10, color: 'green' }}>
                    Selesai: {formatDate(item.finished_at)}
                </Text>
            )}
        </View>
        <TouchableOpacity 
            style={[styles.smallBtn, item.done ? styles.btnGreen : styles.btnGrey]} 
            onPress={() => handleToggle(item)}
        >
            <Text style={{color: '#fff', fontSize: 12}}>
                {item.done ? "✓" : "☐"}
            </Text>
        </TouchableOpacity>

        <View style={{ width: 4 }} />
        <Button title="Edit" onPress={() => startEdit(item)} />
        <View style={{ width: 4 }} />
        <Button color="#d9534f" title="Del" onPress={() => confirmDelete(item)} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Todo (SQLite)</Text>
      <View style={{ zIndex: 10 }}> 
        <View style={styles.inputRow}>
          <TouchableOpacity 
              style={[styles.statusInputBtn, inputDone ? styles.btnGreen : styles.btnOutline]}
              onPress={() => setInputDone(prev => prev ? 0 : 1)}
          >
              <Text style={inputDone ? {color:'#fff'} : {color:'#888'}}>
                  {inputDone ? "✓" : "☐"}
              </Text>
          </TouchableOpacity>
          <TextInput
            placeholder="Tulis todo..."
            value={text}
            onChangeText={setText}
            style={styles.input}
          />
          <Button title={editingId ? "Simpan" : "Tambah"} onPress={handleAddOrUpdate} />

          <View style={{ width: 8 }} />
          <TouchableOpacity 
              style={[styles.filterToggleBtn, showFilter && styles.filterToggleActive]} 
              onPress={() => setShowFilter(!showFilter)}
          >
              <Text style={{ fontSize: 14, color: showFilter ? '#fff' : '#555', fontWeight: 'bold' }}>
                  {showFilter ? "▲" : "▼"}
              </Text>
          </TouchableOpacity>
        </View>
        {showFilter && (
          <View style={styles.filterMenuContainer}>
              <Text style={styles.filterLabel}>Tampilkan berdasarkan:</Text>
              <View style={styles.filterChipsRow}>
                  <TouchableOpacity 
                      style={[styles.filterChip, filter === 'ALL' && styles.filterChipActive]} 
                      onPress={() => changeFilter('ALL')} 
                  >
                      <Text style={[styles.filterChipText, filter === 'ALL' && styles.textWhite]}>Semua</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                      style={[styles.filterChip, filter === 'PENDING' && styles.filterChipActive]} 
                      onPress={() => changeFilter('PENDING')}
                  >
                      <Text style={[styles.filterChipText, filter === 'PENDING' && styles.textWhite]}>Belum</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                      style={[styles.filterChip, filter === 'DONE' && styles.filterChipActive]} 
                      onPress={() => changeFilter('DONE')}
                  >
                      <Text style={[styles.filterChipText, filter === 'DONE' && styles.textWhite]}>Selesai</Text>
                  </TouchableOpacity>
              </View>
          </View>
        )}
      </View>
      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={{ marginTop: 10, color: '#888' }}>Memuat data...</Text>
        </View>
      ) : (
        <FlatList
            data={filteredTodos}
            keyExtractor={(i) => String(i.id)}
            renderItem={renderItem}
            contentContainerStyle={{ paddingTop: 8 }}
            ListEmptyComponent={() => (
                <Text style={{ textAlign: "center", marginTop: 20, color: '#999' }}>
                    Tidak ada todo untuk filter ini.
                </Text>
            )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f5f5f5' },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 16, color: '#333' },
  inputRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  
  statusInputBtn: {
      width: 40, height: 40, 
      justifyContent: 'center', alignItems: 'center',
      borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
      marginRight: 8, backgroundColor: '#fff'
  },
  
  input: { flex: 1, borderWidth: 1, borderColor: "#ccc", padding: 10, marginRight: 8, borderRadius: 8, backgroundColor: '#fff', height: 40 },
  filterToggleBtn: {
      height: 36,
      paddingHorizontal: 8,
      justifyContent: 'center', alignItems: 'center',
      borderRadius: 6,
      backgroundColor: '#e0e0e0',
  },
  filterToggleActive: {
      backgroundColor: '#555',
  },
  filterMenuContainer: {
      backgroundColor: '#fff',
      padding: 12,
      borderRadius: 12,
      marginBottom: 16,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 4, 
      borderWidth: 1,
      borderColor: '#eee'
  },
  filterLabel: { fontSize: 12, color: '#888', marginBottom: 8, fontWeight: '600' },
  filterChipsRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
      paddingVertical: 6, paddingHorizontal: 16,
      borderRadius: 20,
      backgroundColor: '#f0f0f0',
      borderWidth: 1, borderColor: '#eee'
  },
  filterChipActive: { 
      backgroundColor: '#007AFF', 
      borderColor: '#007AFF' 
  },
  filterChipText: { fontSize: 13, color: '#555', fontWeight: '500' },
  textWhite: { color: '#fff' },
  itemRow: { 
      flexDirection: "row", alignItems: "center", 
      padding: 12, 
      marginBottom: 8,
      backgroundColor: '#fff', 
      borderRadius: 8,
      shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 1, elevation: 1
  },
  itemText: { fontSize: 16, color: '#333' },
  doneText: { textDecorationLine: "line-through", color: "#aaa" },

  smallBtn: {
      width: 30, height: 30,
      borderRadius: 4,
      justifyContent: 'center', alignItems: 'center'
  },
  btnGreen: { backgroundColor: '#28a745' },
  btnGrey: { backgroundColor: '#ccc' },
  btnOutline: { backgroundColor: 'transparent', borderColor: '#ccc', borderWidth: 1 }
});