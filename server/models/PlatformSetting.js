import mongoose from 'mongoose';

const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    marketplaceName: { type: String, default: 'SKY STORE' },
    defaultCommissionRate: { type: Number, default: 10, min: 0, max: 60 },
    shippingFee: { type: Number, default: 99, min: 0 },
    freeShippingThreshold: { type: Number, default: 999, min: 0 },
    requireProductApproval: { type: Boolean, default: false },
    gstinRequired: { type: Boolean, default: false },
    supportEmail: { type: String, default: 'support@skystore.com' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('PlatformSetting', platformSettingSchema);
