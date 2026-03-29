import React, { useState } from 'react';
import { View, Text, Modal, Pressable, TextInput, ScrollView, Image, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Camera, X, Check, FileText, File as FileIcon, Plus, Trash2 } from './Icons';
import * as API from '../services/apiService';
import { Bill, BillProduct } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface AddBillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bill: Bill) => void;
}

const resizeImage = async (uri: string, maxWidth = 600): Promise<string> => {
  const manipResult = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: maxWidth } }],
    { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
  );
  return `data:image/jpeg;base64,${manipResult.base64}`;
};

const AddBillModal: React.FC<AddBillModalProps> = ({ isOpen, onClose, onSave }) => {
  const [fileData, setFileData] = useState<{ base64: string, type: string, name: string, uri: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const [draftBill, setDraftBill] = useState<Partial<Bill>>({});

  if (!isOpen) return null;

  const handlePickImage = async () => {
    try {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setIsAnalyzing(true);
        const asset = result.assets[0];
        const base64Str = asset.base64 || '';
        
        setFileData({
          base64: `data:image/jpeg;base64,${base64Str}`,
          type: 'image/jpeg',
          name: asset.fileName || 'image.jpg',
          uri: asset.uri
        });

        // Analyze using Backend API
        const data = await API.scanBill(base64Str, 'image/jpeg');

        setDraftBill(data);
        setStep('review');
      }
    } catch (error: any) {
      console.error(error);
      setFileData(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (draftBill.merchantName && draftBill.totalAmount !== undefined) {
      try {
        setIsSaving(true);
        let finalImage = undefined;

        if (fileData?.uri) {
           finalImage = await resizeImage(fileData.uri);
           // Final image is guaranteed base64
        }

        const newBill: Bill = {
          id: uuidv4(),
          merchantName: draftBill.merchantName,
          date: draftBill.date || new Date().toISOString().split('T')[0],
          totalAmount: draftBill.totalAmount,
          currency: draftBill.currency || 'USD',
          category: draftBill.category || 'Other',
          description: draftBill.description || 'Scanned Bill',
          originalImage: finalImage,
          products: (draftBill.products || []).map(p => ({
            ...p,
            id: p.id || uuidv4()
          })) as BillProduct[],
          decimals: draftBill.decimals,
          mimeType: (draftBill as any).mime_type || fileData?.type
        };
        onSave(newBill);
        reset();
      } catch (error) {
        console.error("Error preparing bill for save:", error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const addProduct = () => {
    const newProduct: BillProduct = {
      id: uuidv4(),
      name: '',
      code: '',
      price: 0,
      quantity: 1
    };
    setDraftBill({
      ...draftBill,
      products: [...(draftBill.products || []), newProduct]
    });
  };

  const updateProduct = (index: number, field: keyof BillProduct, value: any) => {
    const updatedProducts = [...(draftBill.products || [])];
    updatedProducts[index] = { ...updatedProducts[index], [field]: value };
    setDraftBill({ ...draftBill, products: updatedProducts });
  };

  const removeProduct = (index: number) => {
    const updatedProducts = (draftBill.products || []).filter((_, i) => i !== index);
    setDraftBill({ ...draftBill, products: updatedProducts });
  };

  const reset = () => {
    setFileData(null);
    setStep('upload');
    setDraftBill({});
    setIsSaving(false);
    onClose();
  };

  return (
    <Modal visible={isOpen} transparent={true} animationType="slide" onRequestClose={reset}>
      <View className="flex-1 justify-end sm:justify-center bg-black/60 p-4 sm:p-6">
        <View className="bg-white w-full rounded-3xl shadow-2xl overflow-hidden max-h-[90%] flex-col">

          {/* Header */}
          <View className="flex-row justify-between items-center p-4 border-b border-slate-100">
            <Text className="text-lg font-bold text-slate-800">
              {step === 'upload' ? 'Add Purchase Bill' : 'Review Details'}
            </Text>
            <Pressable onPress={reset} className="p-2 bg-slate-100 rounded-full">
              <X size={20} color="#475569" />
            </Pressable>
          </View>

          {/* Content */}
          <ScrollView className="flex-1 p-6" showsVerticalScrollIndicator={false}>

            {step === 'upload' && (
              <Pressable 
                className="flex-col items-center justify-center h-64 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50"
                onPress={handlePickImage}
              >
                {isAnalyzing ? (
                  <View className="items-center">
                    <ActivityIndicator size="large" color="#0EA5E9" />
                    <Text className="text-slate-500 font-medium mt-3">Analyzing image...</Text>
                  </View>
                ) : (
                  <View className="items-center">
                    <View className="bg-white p-4 rounded-full shadow-sm mb-4">
                      <Camera size={32} color="#0EA5E9" />
                    </View>
                    <Text className="text-slate-600 font-medium">Tap to pick from gallery</Text>
                  </View>
                )}
              </Pressable>
            )}

            {step === 'review' && (
              <View className="space-y-6">
                {/* File Preview */}
                {fileData && (
                  <View className="flex-row items-center p-3 bg-slate-50 rounded-xl border border-slate-100 mb-6">
                    {fileData.type.startsWith('image/') ? (
                      <Image source={{ uri: fileData.uri }} className="w-12 h-12 rounded-lg" />
                    ) : (
                      <View className="w-12 h-12 bg-blue-100 flex items-center justify-center rounded-lg">
                        <FileIcon size={24} color="#2563EB" />
                      </View>
                    )}
                    <View className="flex-1 ml-3">
                      <Text className="text-sm font-medium text-slate-800" numberOfLines={1}>{fileData.name}</Text>
                      <Text className="text-xs text-slate-500 uppercase">{fileData.type.split('/')[1]}</Text>
                    </View>
                    <Pressable onPress={() => setStep('upload')}>
                      <Text className="text-xs text-[#0EA5E9] font-bold">Change</Text>
                    </Pressable>
                  </View>
                )}

                <View className="space-y-4 mb-6">
                  <View className="mb-4">
                    <Text className="text-xs font-medium text-slate-500 mb-1">Merchant</Text>
                    <TextInput
                      value={draftBill.merchantName || ''}
                      onChangeText={t => setDraftBill({ ...draftBill, merchantName: t })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold"
                    />
                  </View>

                  <View className="flex-row mb-4 space-x-4 gap-4">
                    <View className="flex-1">
                      <Text className="text-xs font-medium text-slate-500 mb-1">Total Amount</Text>
                      <TextInput
                        value={draftBill.totalAmount !== undefined ? draftBill.totalAmount.toString() : ''}
                        onChangeText={t => setDraftBill({ ...draftBill, totalAmount: parseFloat(t) || 0 })}
                        keyboardType="numeric"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold"
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-medium text-slate-500 mb-1">Date</Text>
                      <TextInput
                        value={draftBill.date || ''}
                        onChangeText={t => setDraftBill({ ...draftBill, date: t })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold"
                      />
                    </View>
                  </View>
                </View>

                {/* Products Section */}
                <View className="space-y-3 mb-10">
                  <View className="flex-row justify-between items-center mb-3">
                    <Text className="text-sm font-bold text-slate-700">Products</Text>
                    <Pressable onPress={addProduct} className="flex-row items-center space-x-1 gap-1">
                      <Plus size={14} color="#0EA5E9" />
                      <Text className="text-xs text-[#0EA5E9] font-bold">Add Item</Text>
                    </Pressable>
                  </View>

                  <View className="space-y-3">
                    {(draftBill.products || []).map((product, idx) => (
                      <View key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3 relative">
                        <Pressable
                          onPress={() => removeProduct(idx)}
                          className="absolute top-2 right-2 p-1 z-10"
                        >
                          <Trash2 size={16} color="#94A3B8" />
                        </Pressable>
                        <TextInput
                          placeholder="Product Name"
                          value={product.name}
                          onChangeText={t => updateProduct(idx, 'name', t)}
                          className="w-full text-sm font-bold text-slate-800 mb-2 mt-4"
                        />
                        <View className="flex-row gap-2">
                          <View className="flex-1">
                            <Text className="text-[10px] uppercase text-slate-400 font-bold">Code</Text>
                            <TextInput
                              value={product.code}
                              onChangeText={t => updateProduct(idx, 'code', t)}
                              className="text-xs text-slate-600 border-b border-slate-200"
                            />
                          </View>
                          <View className="flex-1">
                            <Text className="text-[10px] uppercase text-slate-400 font-bold">Price</Text>
                            <TextInput
                              value={product.price !== undefined ? product.price.toString() : ''}
                              onChangeText={t => updateProduct(idx, 'price', parseFloat(t) || 0)}
                              keyboardType="numeric"
                              className="text-xs text-slate-600 border-b border-slate-200"
                            />
                          </View>
                          <View className="flex-1">
                            <Text className="text-[10px] uppercase text-slate-400 font-bold">Qty</Text>
                            <TextInput
                              value={product.quantity !== undefined ? product.quantity.toString() : ''}
                              onChangeText={t => updateProduct(idx, 'quantity', parseInt(t) || 0)}
                              keyboardType="numeric"
                              className="text-xs text-slate-600 border-b border-slate-200"
                            />
                          </View>
                        </View>
                      </View>
                    ))}
                    {(draftBill.products || []).length === 0 && (
                      <Text className="text-center py-4 text-slate-400 text-xs italic">No products extracted. Add them manually.</Text>
                    )}
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          {step === 'review' && (
            <View className="p-4 bg-slate-50 border-t border-slate-200">
              <Pressable
                onPress={handleSave}
                disabled={isSaving}
                className={`w-full py-3.5 rounded-xl flex-row items-center justify-center space-x-2 gap-2 ${isSaving ? 'bg-slate-400' : 'bg-[#0EA5E9]'}`}
              >
                {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Check size={20} color="#fff" />}
                <Text className="text-white font-bold">{isSaving ? 'Saving...' : 'Save Purchase Bill'}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default AddBillModal;
