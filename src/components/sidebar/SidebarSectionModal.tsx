import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, X } from 'lucide-react';
import { FRAMER_EXIT_TRANSITION, FRAMER_POPUP_TRANSITION } from '../../lib/motion/springs';
import { useChamberStore } from '../../store/useChamberStore';
import type { SidebarSectionFilter } from '../../types';

export function SidebarSectionModal() {
  const {
    sectionModalOpen,
    editingSection,
    closeSectionModal,
    settings,
    saveCustomSection,
    deleteCustomSection,
  } = useChamberStore();

  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('');
  const [activity, setActivity] = useState<SidebarSectionFilter['activity']>('any');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [onlyRunning, setOnlyRunning] = useState(false);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [claims, setClaims] = useState(true);
  const [hideWhenEmpty, setHideWhenEmpty] = useState(false);

  useEffect(() => {
    if (!sectionModalOpen) return;
    if (editingSection) {
      setName(editingSection.name);
      setKeywords(editingSection.filter.text.join(', '));
      setActivity(editingSection.filter.activity);
      setOnlyPinned(editingSection.filter.pins.includes('pinned'));
      setOnlyRunning(editingSection.filter.states.includes('running'));
      setSelectedProjectIds(editingSection.filter.projectIds);
      setClaims(editingSection.claims);
      setHideWhenEmpty(editingSection.hideWhenEmpty);
    } else {
      setName('');
      setKeywords('');
      setActivity('any');
      setOnlyPinned(false);
      setOnlyRunning(false);
      setSelectedProjectIds([]);
      setClaims(true);
      setHideWhenEmpty(false);
    }
  }, [sectionModalOpen, editingSection]);

  const toggleProject = (id: string) => {
    setSelectedProjectIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const text = keywords
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    await saveCustomSection({
      id: editingSection?.id,
      name: name.trim(),
      grouping: 'time',
      claims,
      hideWhenEmpty,
      filter: {
        states: onlyRunning ? ['running'] : [],
        pins: onlyPinned ? ['pinned'] : [],
        projectIds: selectedProjectIds,
        activity,
        text,
      },
    });
    closeSectionModal();
  };

  return (
    <AnimatePresence>
      {sectionModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FRAMER_EXIT_TRANSITION}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          onClick={closeSectionModal}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 4 }}
            transition={FRAMER_POPUP_TRANSITION}
            className="oc-floating w-full max-w-md overflow-hidden rounded-xl border"
            style={{
              backgroundColor: 'var(--popover)',
              borderColor: 'var(--oc-edge)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-4 py-3"
              style={{ borderColor: 'var(--divider)' }}
            >
              <h3 className="text-[13.5px] font-semibold" style={{ color: 'var(--foreground)' }}>
                {editingSection ? '编辑自定义侧栏分组' : '新建自定义侧栏分组'}
              </h3>
              <button
                type="button"
                onClick={closeSectionModal}
                className="rounded p-1 hover:bg-[var(--interactive-hover)]"
                style={{ color: 'var(--muted-foreground)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 p-4 text-xs">
              <div>
                <label className="mb-1 block font-medium" style={{ color: 'var(--foreground)' }}>
                  分组名称
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：特征检测 / 紧急排查 / 今日重点"
                  className="w-full rounded-md border px-2.5 py-1.5 text-xs outline-none focus:border-[var(--primary)]"
                  style={{
                    backgroundColor: 'var(--sidebar)',
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)',
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block font-medium" style={{ color: 'var(--foreground)' }}>
                  标题/路径关键词（逗号分隔，留空不限）
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="例如：fix, 报错, acp"
                  className="w-full rounded-md border px-2.5 py-1.5 text-xs outline-none focus:border-[var(--primary)]"
                  style={{
                    backgroundColor: 'var(--sidebar)',
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium" style={{ color: 'var(--foreground)' }}>
                    时间范围
                  </label>
                  <select
                    value={activity}
                    onChange={(e) => setActivity(e.target.value as SidebarSectionFilter['activity'])}
                    className="w-full rounded-md border px-2.5 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--sidebar)',
                      borderColor: 'var(--border)',
                      color: 'var(--foreground)',
                    }}
                  >
                    <option value="any">不限时间</option>
                    <option value="today">今天活跃</option>
                    <option value="week">最近 7 天</option>
                  </select>
                </div>

                <div className="space-y-1.5 pt-4">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={onlyPinned}
                      onChange={(e) => setOnlyPinned(e.target.checked)}
                    />
                    <span style={{ color: 'var(--fg-secondary)' }}>仅包含已置顶</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={onlyRunning}
                      onChange={(e) => setOnlyRunning(e.target.checked)}
                    />
                    <span style={{ color: 'var(--fg-secondary)' }}>仅包含运行中</span>
                  </label>
                </div>
              </div>

              {(settings?.workspaces.length || 0) > 0 && (
                <div>
                  <label className="mb-1.5 block font-medium" style={{ color: 'var(--foreground)' }}>
                    限定项目（不选则匹配全部）
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {settings!.workspaces.map((ws) => {
                      const active = selectedProjectIds.includes(ws.id);
                      return (
                        <button
                          key={ws.id}
                          type="button"
                          onClick={() => toggleProject(ws.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px] transition-colors"
                          style={{
                            borderColor: active ? 'var(--primary)' : 'var(--divider)',
                            backgroundColor: active ? 'var(--user-bubble-bg)' : 'var(--sidebar)',
                            color: active ? 'var(--foreground)' : 'var(--muted-foreground)',
                          }}
                        >
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ws.color }} />
                          <span>{ws.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4 pt-1">
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={claims} onChange={(e) => setClaims(e.target.checked)} />
                  <span style={{ color: 'var(--fg-secondary)' }}>认领匹配会话（不在下方重复）</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={hideWhenEmpty}
                    onChange={(e) => setHideWhenEmpty(e.target.checked)}
                  />
                  <span style={{ color: 'var(--fg-secondary)' }}>为空时隐藏</span>
                </label>
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingSection ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCustomSection(editingSection.id);
                      closeSectionModal();
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs hover:bg-[var(--interactive-hover)]"
                    style={{ color: 'var(--status-error)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>删除分组</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeSectionModal}
                    className="rounded-md border px-3 py-1.5 hover:bg-[var(--interactive-hover)]"
                    style={{ borderColor: 'var(--border)', color: 'var(--fg-secondary)' }}
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="rounded-md px-3 py-1.5 font-medium text-white"
                    style={{ backgroundColor: 'var(--primary)' }}
                  >
                    保存分组
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
