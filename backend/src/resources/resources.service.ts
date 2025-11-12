import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Resource, ResourceType } from './schemas/resource.schema';
import { AvoidCategory } from 'src/common/enums/avoid-category.enum';
import { Model } from 'mongoose';

@Injectable()
export class ResourcesService {
  constructor(
    @InjectModel(Resource.name) private readonly resourceModel: Model<Resource>,
  ) {}

  findAll(category?: AvoidCategory): Promise<Resource[]> {
    const filter = category ? { category } : {};
    return this.resourceModel.find(filter).sort({ createdAt: -1 }).exec(); // Sort by newest
  }

  findByUrl(url: string): Promise<Resource | null> {
    return this.resourceModel.findOne({ url }).exec();
  }

  async createExternalResource(
    resourceData: Partial<Resource>,
  ): Promise<Resource> {
    const newResource = new this.resourceModel({
      ...resourceData,
      resourceType: ResourceType.EXTERNAL_REDIRECT,
      content: null,
    });
    return newResource.save();
  }
}
