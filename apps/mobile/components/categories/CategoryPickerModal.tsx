/**
 * CategoryPickerModal
 *
 * Full-screen modal for picking a bill category. Features:
 *  - Search across all categories
 *  - Grid of parent categories
 *  - Drill-down to subcategories
 *  - "Add Custom" option to create a new category on the fly
 */

import { useState, useMemo } from 'react';
import {
  Modal, View, Pressable, ScrollView, TextInput,
  KeyboardAvoidingView, Platform, Alert, Text as RNText,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCategoryTree, useCreateCategory } from '@clarity/api';
import type { Category } from '@clarity/api';
import { useThemePreference } from '../providers/ThemeProvider';

// ── Colour palette for custom categories ─────────────────────
const COLOUR_OPTIONS = [
  '#1B2B4B', '#4ECDC4', '#f59e0b', '#ef4444', '#10b981',
  '#8b5cf6', '#0ea5e9', '#ec4899', '#6366f1', '#84cc16',
];

const ICON_OPTIONS = [
  '📋', '💰', '🏠', '🚗', '✈️', '🎮', '🍕', '🐾', '💄', '🎁',
  '🔧', '📦', '🎵', '💻', '🌿', '🏋️', '🎓', '📸', '🔑', '⭐',
];

// ── Types ─────────────────────────────────────────────────────

type Props = {
  visible: boolean;
  householdId: string;
  selectedId: string | null;
  onSelect: (categoryId: string | null) => void;
  onClose: () => void;
};

// ── Component ─────────────────────────────────────────────────

export function CategoryPickerModal({
  visible, householdId, selectedId, onSelect, onClose,
}: Props) {
  const { colors: c } = useThemePreference();
  const { tree, isLoading } = useCategoryTree(householdId);
  const createCategory = useCreateCategory();

  // Navigation state
  const [activeParent, setActiveParent] = useState<Category | null>(null);
  const [searchQuery, setSearchQuery]   = useState('');

  // Custom category creation
  const [showCustom,  setShowCustom]   = useState(false);
  const [customName,  setCustomName]   = useState('');
  const [customIcon,  setCustomIcon]   = useState('📋');
  const [customColor, setCustomColor]  = useState('#9ca3af');

  // ── Derived data ─────────────────────────────────────────

  const allCategories = useMemo(() => {
    const flat: Category[] = [];
    for (const parent of tree) {
      flat.push(parent);
      if (parent.subcategories) flat.push(...parent.subcategories);
    }
    return flat;
  }, [tree]);

  const searchResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];
    return allCategories.filter((c) =>
      c.name.toLowerCase().includes(q)
    );
  }, [searchQuery, allCategories]);

  const isSearching = searchQuery.trim().length > 0;

  // ── Handlers ─────────────────────────────────────────────

  const handleSelect = (cat: Category) => {
    onSelect(cat.id);
    onClose();
    reset();
  };

  const handleClearCategory = () => {
    onSelect(null);
    onClose();
    reset();
  };

  const handleParentPress = (parent: Category) => {
    if (!parent.subcategories || parent.subcategories.length === 0) {
      handleSelect(parent);
    } else {
      setActiveParent(parent);
    }
  };

  const handleCreateCustom = async () => {
    if (!customName.trim()) {
      Alert.alert('Name required', 'Enter a name for your custom category.');
      return;
    }
    try {
      const created = await createCategory.mutateAsync({
        householdId,
        parentId: activeParent?.id ?? null,
        name: customName.trim(),
        icon: customIcon,
        color: customColor,
      });
      onSelect(created.id);
      onClose();
      reset();
    } catch (e: any) {
      Alert.alert('Could not create category', e.message);
    }
  };

  const reset = () => {
    setActiveParent(null);
    setSearchQuery('');
    setShowCustom(false);
    setCustomName('');
    setCustomIcon('📋');
    setCustomColor('#9ca3af');
  };

  const handleClose = () => {
    onClose();
    reset();
  };

  // ── Render ────────────────────────────────────────────────

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: c.page }} edges={['top']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* ── Header ── */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 16, paddingVertical: 14,
            backgroundColor: c.surface,
            borderBottomWidth: 1, borderBottomColor: c.border,
          }}>
            {activeParent && !isSearching ? (
              <Pressable
                onPress={() => setActiveParent(null)}
                style={{ padding: 4, marginRight: 8 }}
                hitSlop={8}
              >
                <HeaderText style={{ color: '#4ECDC4' }}>← Back</HeaderText>
              </Pressable>
            ) : (
              <Pressable
                onPress={handleClose}
                style={{ padding: 4, marginRight: 8 }}
                hitSlop={8}
              >
                <HeaderText style={{ color: c.mutedText }}>Cancel</HeaderText>
              </Pressable>
            )}
            <HeaderText style={{ flex: 1, color: c.text, fontWeight: '700', fontSize: 17 }}>
              {activeParent && !isSearching ? activeParent.name : 'Choose Category'}
            </HeaderText>
          </View>

          {/* ── Search ── */}
          {!showCustom && (
            <View style={{ paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border }}>
              <View style={{
                flexDirection: 'row', alignItems: 'center',
                backgroundColor: c.activeSurface, borderRadius: 12,
                paddingHorizontal: 12, paddingVertical: 8,
              }}>
                <BodyText style={{ color: c.mutedText, marginRight: 8 }}>🔍</BodyText>
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search categories..."
                  placeholderTextColor={c.mutedText}
                  style={{ flex: 1, fontSize: 15, color: c.text }}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {searchQuery.length > 0 && (
                  <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                    <BodyText style={{ color: c.mutedText, fontSize: 18, lineHeight: 20 }}>✕</BodyText>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 32 }}
            keyboardShouldPersistTaps="handled"
          >
            {isLoading ? (
              <View style={{ alignItems: 'center', paddingTop: 40 }}>
                <BodyText style={{ color: c.mutedText }}>Loading categories…</BodyText>
              </View>

            ) : showCustom ? (
              // ── Custom category form ──
              <CustomCategoryForm
                name={customName}
                onNameChange={setCustomName}
                icon={customIcon}
                onIconChange={setCustomIcon}
                color={customColor}
                onColorChange={setCustomColor}
                parentName={activeParent?.name}
                isSaving={createCategory.isPending}
                onSave={handleCreateCustom}
                onCancel={() => setShowCustom(false)}
              />

            ) : isSearching ? (
              // ── Search results ──
              <View style={{ paddingTop: 8 }}>
                {searchResults.length === 0 ? (
                  <View style={{ alignItems: 'center', paddingTop: 32 }}>
                    <BodyText style={{ color: c.mutedText }}>No categories found</BodyText>
                    <Pressable
                      onPress={() => { setShowCustom(true); setCustomName(searchQuery); }}
                      style={{ marginTop: 12, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#1B2B4B', borderRadius: 12 }}
                    >
                      <BodyText style={{ color: '#fff', fontWeight: '600' }}>
                        Create "{searchQuery}"
                      </BodyText>
                    </Pressable>
                  </View>
                ) : (
                  searchResults.map((cat) => (
                    <CategoryRow
                      key={cat.id}
                      category={cat}
                      isSelected={cat.id === selectedId}
                      onPress={() => handleSelect(cat)}
                    />
                  ))
                )}
              </View>

            ) : activeParent ? (
              // ── Subcategory list ──
              <View>
                {/* Parent itself as an option */}
                <CategoryRow
                  category={activeParent}
                  isSelected={activeParent.id === selectedId}
                  onPress={() => handleSelect(activeParent)}
                  subtitle="General"
                />
                <SectionDivider label="Sub-categories" />
                {(activeParent.subcategories ?? []).map((sub) => (
                  <CategoryRow
                    key={sub.id}
                    category={sub}
                    isSelected={sub.id === selectedId}
                    onPress={() => handleSelect(sub)}
                  />
                ))}
                <View style={{ height: 1, backgroundColor: c.border, marginVertical: 8 }} />
                <Pressable
                  onPress={() => setShowCustom(true)}
                  style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 }}
                >
                  <View style={{
                    width: 40, height: 40, borderRadius: 20,
                    backgroundColor: c.activeSurface,
                    alignItems: 'center', justifyContent: 'center', marginRight: 12,
                  }}>
                    <BodyText style={{ fontSize: 20 }}>➕</BodyText>
                  </View>
                  <BodyText style={{ color: '#1B2B4B', fontWeight: '600' }}>
                    Add custom sub-category
                  </BodyText>
                </Pressable>
              </View>

            ) : (
              // ── Parent category grid ──
              <View>
                {/* "None" option */}
                <Pressable
                  onPress={handleClearCategory}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 16, paddingVertical: 12,
                    backgroundColor: selectedId === null ? c.chip : c.surface,
                    borderBottomWidth: 1, borderBottomColor: c.border,
                  }}
                >
                  <View style={{
                    width: 40, height: 40, borderRadius: 20,
                    backgroundColor: c.activeSurface,
                    alignItems: 'center', justifyContent: 'center', marginRight: 12,
                  }}>
                    <BodyText style={{ fontSize: 20 }}>✕</BodyText>
                  </View>
                  <BodyText style={{ color: c.text, fontWeight: selectedId === null ? '700' : '400' }}>
                    No category
                  </BodyText>
                  {selectedId === null && (
                    <BodyText style={{ marginLeft: 'auto', color: '#10b981', fontWeight: '700' }}>✓</BodyText>
                  )}
                </Pressable>

                {/* Category grid — 2 columns */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 }}>
                  {tree.map((parent) => (
                    <ParentCategoryCell
                      key={parent.id}
                      category={parent}
                      isSelected={
                        parent.id === selectedId ||
                        (parent.subcategories ?? []).some((s) => s.id === selectedId)
                      }
                      onPress={() => handleParentPress(parent)}
                    />
                  ))}
                </View>

                {/* Add custom at top level */}
                <Pressable
                  onPress={() => setShowCustom(true)}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    marginHorizontal: 16, marginTop: 4,
                    paddingVertical: 14, paddingHorizontal: 16,
                    backgroundColor: c.surface,
                    borderRadius: 16, borderWidth: 1, borderColor: c.border,
                    borderStyle: 'dashed',
                  }}
                >
                  <BodyText style={{ fontSize: 22, marginRight: 10 }}>➕</BodyText>
                  <View>
                    <BodyText style={{ color: '#1B2B4B', fontWeight: '600' }}>Add custom category</BodyText>
                    <CaptionText style={{ color: c.mutedText }}>Create your own icon & label</CaptionText>
                  </View>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

// ── Sub-components ────────────────────────────────────────────

function ParentCategoryCell({
  category, isSelected, onPress,
}: { category: Category; isSelected: boolean; onPress: () => void }) {
  const { colors: c } = useThemePreference();
  const hasChildren = (category.subcategories ?? []).length > 0;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        width: '47%',
        backgroundColor: isSelected ? category.color + '18' : c.surface,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: isSelected ? category.color : c.border,
        padding: 14,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <BodyText style={{ fontSize: 28, marginBottom: 6 }}>{category.icon}</BodyText>
      <BodyText style={{ fontSize: 14, fontWeight: '600', color: c.text }}>{category.name}</BodyText>
      {hasChildren && (
        <CaptionText style={{ color: c.mutedText, marginTop: 2 }}>
          {category.subcategories!.length} sub-categories ›
        </CaptionText>
      )}
      {isSelected && (
        <View style={{
          position: 'absolute', top: 8, right: 8,
          width: 20, height: 20, borderRadius: 10,
          backgroundColor: category.color,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <BodyText style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>✓</BodyText>
        </View>
      )}
    </Pressable>
  );
}

function CategoryRow({
  category, isSelected, onPress, subtitle,
}: { category: Category; isSelected: boolean; onPress: () => void; subtitle?: string }) {
  const { colors: c } = useThemePreference();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingVertical: 13,
        backgroundColor: isSelected ? category.color + '12' : (pressed ? c.activeSurface : c.surface),
        borderBottomWidth: 1, borderBottomColor: c.border,
      })}
    >
      <View style={{
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: category.color + '20',
        alignItems: 'center', justifyContent: 'center', marginRight: 12,
      }}>
        <BodyText style={{ fontSize: 20 }}>{category.icon}</BodyText>
      </View>
      <View style={{ flex: 1 }}>
        <BodyText style={{ color: c.text, fontWeight: isSelected ? '700' : '400' }}>
          {category.name}
        </BodyText>
        {subtitle && (
          <CaptionText style={{ color: c.mutedText }}>{subtitle}</CaptionText>
        )}
      </View>
      {isSelected && (
        <BodyText style={{ color: category.color, fontWeight: '700', marginLeft: 8 }}>✓</BodyText>
      )}
    </Pressable>
  );
}

function SectionDivider({ label }: { label: string }) {
  const { colors: c } = useThemePreference();
  return (
    <View style={{
      paddingHorizontal: 16, paddingVertical: 8,
      backgroundColor: c.page,
      borderBottomWidth: 1, borderBottomColor: c.border,
    }}>
      <CaptionText style={{ color: c.mutedText, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </CaptionText>
    </View>
  );
}

function CustomCategoryForm({
  name, onNameChange, icon, onIconChange, color, onColorChange,
  parentName, isSaving, onSave, onCancel,
}: {
  name: string; onNameChange: (v: string) => void;
  icon: string; onIconChange: (v: string) => void;
  color: string; onColorChange: (v: string) => void;
  parentName?: string;
  isSaving: boolean;
  onSave: () => void;
  onCancel: () => void;
}) {
  const { colors: c } = useThemePreference();
  return (
    <View style={{ padding: 20 }}>
      <BodyText style={{ fontSize: 17, fontWeight: '700', color: c.text, marginBottom: 4 }}>
        New Category
      </BodyText>
      {parentName && (
        <CaptionText style={{ color: c.mutedText, marginBottom: 16 }}>
          Sub-category of {parentName}
        </CaptionText>
      )}

      {/* Preview */}
      <View style={{
        alignItems: 'center', marginBottom: 24,
        padding: 20, backgroundColor: color + '15',
        borderRadius: 20, borderWidth: 2, borderColor: color,
      }}>
        <BodyText style={{ fontSize: 40, marginBottom: 8 }}>{icon}</BodyText>
        <BodyText style={{ fontSize: 17, fontWeight: '700', color: c.text }}>
          {name || 'Category name'}
        </BodyText>
      </View>

      {/* Name input */}
      <FormLabel>Name</FormLabel>
      <TextInput
        value={name}
        onChangeText={onNameChange}
        placeholder="e.g. Dog Grooming"
        placeholderTextColor={c.mutedText}
        style={{
          borderWidth: 1, borderColor: c.border, borderRadius: 12,
          paddingHorizontal: 14, paddingVertical: 12,
          fontSize: 16, color: c.text, backgroundColor: c.surface,
          marginBottom: 20,
        }}
      />

      {/* Icon picker */}
      <FormLabel>Icon</FormLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {ICON_OPTIONS.map((em) => (
          <Pressable
            key={em}
            onPress={() => onIconChange(em)}
            style={{
              width: 44, height: 44, borderRadius: 12,
              alignItems: 'center', justifyContent: 'center',
              backgroundColor: icon === em ? color + '25' : c.activeSurface,
              borderWidth: 2,
              borderColor: icon === em ? color : 'transparent',
            }}
          >
            <BodyText style={{ fontSize: 22 }}>{em}</BodyText>
          </Pressable>
        ))}
      </View>

      {/* Colour picker */}
      <FormLabel>Color</FormLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 28 }}>
        {COLOUR_OPTIONS.map((c) => (
          <Pressable
            key={c}
            onPress={() => onColorChange(c)}
            style={{
              width: 36, height: 36, borderRadius: 18,
              backgroundColor: c,
              borderWidth: color === c ? 3 : 0,
              borderColor: '#fff',
              shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 3, elevation: 2,
            }}
          />
        ))}
      </View>

      {/* Actions */}
      <Pressable
        onPress={onSave}
        disabled={isSaving}
        style={{
          backgroundColor: isSaving ? '#93adc8' : '#1B2B4B',
          borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginBottom: 10,
        }}
      >
        <BodyText style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
          {isSaving ? 'Creating…' : 'Create Category'}
        </BodyText>
      </Pressable>
      <Pressable
        onPress={onCancel}
        style={{ paddingVertical: 12, alignItems: 'center' }}
      >
        <BodyText style={{ color: c.mutedText }}>Cancel</BodyText>
      </Pressable>
    </View>
  );
}

// ── Minimal text components ───────────────────────────────────

function HeaderText({ children, style }: { children: React.ReactNode; style?: object }) {
  return (
    <BodyText style={[{ fontSize: 15, fontWeight: '600' as const }, style]}>
      {children}
    </BodyText>
  );
}

function BodyText({ children, style }: { children: React.ReactNode; style?: object | object[] }) {
  const { colors: c } = useThemePreference();
  const flatStyle = Array.isArray(style) ? Object.assign({}, ...style) : (style ?? {});
  return <RNText style={[{ fontSize: 15, color: c.text }, flatStyle]}>{children}</RNText>;
}

function CaptionText({ children, style }: { children: React.ReactNode; style?: object }) {
  const { colors: c } = useThemePreference();
  return <RNText style={[{ fontSize: 12, color: c.mutedText }, style]}>{children}</RNText>;
}

function FormLabel({ children }: { children: React.ReactNode }) {
  const { colors: c } = useThemePreference();
  return (
    <RNText style={{ fontSize: 13, fontWeight: '600', color: c.text, marginBottom: 8 }}>
      {children}
    </RNText>
  );
}
