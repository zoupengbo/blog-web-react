import { useState, useRef } from 'react';
import { message, Modal } from 'antd';
import httpService from '../../../common/request';
import { Novel, NovelOutline, Idea } from '../types';
import { formatSettingToMarkdown } from '../utils/volumeParser';

export const useAiNovelData = (
  EMPTY_OUTLINE: NovelOutline,
  setIntervention: (val: string) => void,
  setFanqieBookId: (val: string) => void,
  setFanqieBookName: (val: string) => void,
  setActiveChapterNum: (num: number) => void,
  setChapterContent: (text: string) => void,
  setView: (v: 'list' | 'idea' | 'outline' | 'editor') => void
) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [novels, setNovels] = useState<Novel[]>([]);
  const [selectedNovel, setSelectedNovel] = useState<Novel | null>(null);
  const [selectedOutline, setSelectedOutline] = useState<NovelOutline>(EMPTY_OUTLINE);
  const [draftOutline, setDraftOutline] = useState<NovelOutline | null>(null);
  const [chosenIdea, setChosenIdea] = useState<Idea | null>(null);
  const latestLoadChapterReqRef = useRef<number>(0);
  // 章节正文轻量内存缓存：key 为 `${novelId}:${chNum}`，支持回切已阅章节 0ms 秒出
  const chapterContentCacheRef = useRef<Map<string, string>>(new Map());

  const extractChapterContent = (value: any): string => {
    if (typeof value === 'string') return value;
    if (!value || typeof value !== 'object') return '';
    if (typeof value.content === 'string') return value.content;
    if (typeof value.data?.content === 'string') return value.data.content;
    return '';
  };

  const fetchNovels = async () => {
    setLoading(true);
    try {
      const res: any = await httpService.get(`/ai-novel/list?_t=${Date.now()}`);
      if (res.code === 200) {
        const rawData = res.data;
        const list = Array.isArray(rawData) ? rawData : (rawData?.data || []);
        setNovels(list);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadChapterContent = async (novelId: number, chNum: number) => {
    const reqId = ++latestLoadChapterReqRef.current;
    const cacheKey = `${novelId}:${chNum}`;
    const cachedText = chapterContentCacheRef.current.get(cacheKey);
    if (cachedText !== undefined) {
      // 命中缓存先秒出正文，消除白屏等待感
      setChapterContent(cachedText);
    } else {
      setChapterContent('');
    }
    try {
      const resContent: any = await httpService.get(`/ai-novel/chapter-content?novelId=${novelId}&chapterNumber=${chNum}&_t=${Date.now()}`);
      if (reqId !== latestLoadChapterReqRef.current) {
        return;
      }
      if (resContent.code === 200 && resContent.data) {
        const text = extractChapterContent(resContent.data);
        chapterContentCacheRef.current.set(cacheKey, text);
        // 仅在文本与缓存不同时再触发 setChapterContent，避免多余重渲染
        if (text !== cachedText) {
          setChapterContent(text);
        }
        if (text && text.trim()) {
          setSelectedOutline((prev: any) => {
            if (!prev) return prev;
            const currentList = Array.isArray(prev.chaptersOutline) ? prev.chaptersOutline : [];
            const targetIdx = currentList.findIndex((c: any) => parseInt(c.chapterNumber, 10) === parseInt(chNum as any, 10));
            // 仅当章节缺失或 status/wordCount 实际发生变化时才重建 chaptersOutline，彻底杜绝切章引发的全目录级联重渲染
            if (targetIdx >= 0) {
              const target = currentList[targetIdx];
              if (target.status === 'completed' && Number(target.wordCount) === text.length) {
                return prev;
              }
              const newChapters = currentList.slice();
              newChapters[targetIdx] = { ...target, status: 'completed', wordCount: text.length };
              return { ...prev, chaptersOutline: newChapters };
            }
            const newChapters = [
              ...currentList,
              {
                chapterNumber: chNum,
                title: resContent.data.title || `第 ${chNum} 章`,
                outline: '',
                status: 'completed',
                wordCount: text.length
              }
            ].sort((a: any, b: any) => (parseInt(a.chapterNumber, 10) || 0) - (parseInt(b.chapterNumber, 10) || 0));
            return {
              ...prev,
              chaptersOutline: newChapters
            };
          });
        }
      } else if (cachedText === undefined) {
        setChapterContent('');
      }
    } catch (e) {
      if (reqId === latestLoadChapterReqRef.current && cachedText === undefined) {
        setChapterContent('');
      }
    }
  };

  const loadNovelToEditor = async (novelId: number, targetChapterNum?: number) => {
    setLoading(true);
    try {
      const res: any = await httpService.get(`/ai-novel/detail/${novelId}?_t=${Date.now()}`);
      if (res.code === 200 && res.data && res.data.novel) {
        // 切换/重进小说时清空内存缓存，防止跨会话读取到过期章节文本
        chapterContentCacheRef.current.clear();
        setSelectedNovel(res.data.novel);
        const rawOutline = res.data.outline || EMPTY_OUTLINE;
        const formattedOutline = {
          ...rawOutline,
          worldSetting: formatSettingToMarkdown(rawOutline.worldSetting, 'world'),
          characterSetting: formatSettingToMarkdown(rawOutline.characterSetting, 'character'),
        };
        setSelectedOutline(formattedOutline);
        localStorage.setItem('last_selected_novel_id', String(novelId));

        const chOutline = res.data.outline?.chaptersOutline || [];
        const firstPending = chOutline.find((c: any) => c.status === 'pending');
        const scopedChapterNum = localStorage.getItem(`last_active_chapter_num_${novelId}`);
        const fallbackNum = scopedChapterNum ? parseInt(scopedChapterNum, 10) : (firstPending ? firstPending.chapterNumber : 1);
        const activeNum = targetChapterNum || fallbackNum;

        setActiveChapterNum(activeNum);
        localStorage.setItem('last_active_chapter_num', String(activeNum));
        localStorage.setItem(`last_active_chapter_num_${novelId}`, String(activeNum));

        const activeChapter = chOutline.find((c: any) => c.chapterNumber === activeNum);
        setIntervention(activeChapter?.interventionPrompt || '');

        const savedBookId = localStorage.getItem(`fanqie_book_id_${novelId}`) || '';
        let savedBookName = localStorage.getItem(`fanqie_book_name_${novelId}`) || '';
        if (!savedBookName || savedBookName.includes('权路通天') || savedBookName.includes('市委办') || savedBookName !== res.data.novel.title) {
          savedBookName = res.data.novel.title;
          localStorage.setItem(`fanqie_book_name_${novelId}`, res.data.novel.title);
        }
        setFanqieBookId(savedBookId);
        setFanqieBookName(savedBookName);

        // detail 就绪后立即切入编辑器视图，正文异步加载不阻塞首屏跳转
        setView('editor');
        void loadChapterContent(novelId, activeNum);
      } else {
        localStorage.removeItem('last_selected_novel_id');
        localStorage.removeItem('last_active_chapter_num');
        setSelectedNovel(null);
        setSelectedOutline(EMPTY_OUTLINE);
        setView('list');
        message.error('该小说不存在或已被删除，已为您返回创作列表');
      }
    } catch (e: any) {
      localStorage.removeItem('last_selected_novel_id');
      localStorage.removeItem('last_active_chapter_num');
      setSelectedNovel(null);
      setSelectedOutline(EMPTY_OUTLINE);
      setView('list');
      message.error('获取小说详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteNovel = async (id: number, title: string) => {
    try {
      setLoading(true);
      const res: any = await httpService.delete(`/ai-novel/${id}`);
      if (res.code === 200) {
        message.success(`《${title || '该小说'}》已从工坊中彻底删除！`);
        if (selectedNovel?.id === id) {
          setSelectedNovel(null);
          setSelectedOutline(EMPTY_OUTLINE);
          setView('list');
        }
        await fetchNovels();
      } else {
        message.error(res.msg || '删除失败');
      }
    } catch (e: any) {
      console.error('删除小说异常:', e);
      message.error(e?.message || '网络异常，删除失败');
    } finally {
      setLoading(false);
    }
  };

  const handleExportTxt = () => {
    if (!selectedNovel || !selectedOutline) return;
    Modal.confirm({
      title: '导出作品',
      content: '确定要将当前小说已完成的章节打包导出为 TXT 文件吗？',
      onOk: async () => {
        try {
          const activeChaps = selectedOutline.chaptersOutline.filter(c => c.status === 'completed');
          let finalTxt = `《${selectedNovel.title}》\n作者：${selectedNovel.author}\n\n【世界观设定】\n${selectedOutline.worldSetting}\n\n【核心人物】\n${selectedOutline.characterSetting}\n\n`;

          setLoading(true);
          for (const chap of activeChaps) {
            const resContent: any = await httpService.get(`/ai-novel/chapter-content?novelId=${selectedNovel.id}&chapterNumber=${chap.chapterNumber}`);
            if (resContent.code === 200 && resContent.data) {
              finalTxt += `\n\n${chap.title}\n\n${extractChapterContent(resContent.data)}\n\n--------------------\n`;
            }
          }

          const blob = new Blob([finalTxt], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${selectedNovel.title}_AI全集.txt`;
          link.click();
          URL.revokeObjectURL(url);
          message.success('作品打包导出成功！');
        } catch (e) {
          message.error('导出失败');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const saveChapterContentData = async (
    novelId: number,
    chNum: number,
    content: string,
    showToast = false
  ) => {
    try {
      const currentCh = selectedOutline?.chaptersOutline?.find((c: any) => parseInt(c.chapterNumber, 10) === parseInt(chNum as any, 10));
      const title = currentCh?.title || `第 ${chNum} 章`;

      const res: any = await httpService.post('/ai-novel/save-chapter-content', {
        novelId,
        chapterNumber: chNum,
        content: content || '',
        title
      });
      if (res && res.code === 200) {
        const wordCount = (content || '').trim().length;
        const newStatus = wordCount > 0 ? 'completed' : 'pending';
        setSelectedOutline((prev: any) => {
          if (!prev || !prev.chaptersOutline) return prev;
          return {
            ...prev,
            chaptersOutline: prev.chaptersOutline.map((c: any) =>
              parseInt(c.chapterNumber, 10) === parseInt(chNum as any, 10)
                ? { ...c, status: newStatus, wordCount }
                : c
            )
          };
        });
        if (showToast) {
          message.success('💾 正文保存成功！');
        }
        return true;
      }
    } catch (e) {
      console.error('保存章节正文失败:', e);
      if (showToast) {
        message.error('保存章节正文失败，请重试');
      }
    }
    return false;
  };

  return {
    loading,
    setLoading,
    novels,
    setNovels,
    selectedNovel,
    setSelectedNovel,
    selectedOutline,
    setSelectedOutline,
    draftOutline,
    setDraftOutline,
    chosenIdea,
    setChosenIdea,
    fetchNovels,
    loadChapterContent,
    saveChapterContentData,
    loadNovelToEditor,
    handleDeleteNovel,
    handleExportTxt,
  };
};
