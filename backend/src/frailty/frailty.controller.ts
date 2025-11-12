import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { SubmitFrailtyDto } from './dto/submit-frailty.dto';
import { FrailtyService } from './frailty.service';

@Controller('frailty')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class FrailtyController {
  constructor(private frailtyService: FrailtyService) {}

  @Get('form') // changed from 'forms' to 'form'
  getActiveForm() {
    return this.frailtyService.getActiveForm();
  }

  @Post('submit/:formId')
  submit(
    @Param('formId') formId: string,
    @Req() req,
    @Body() body: SubmitFrailtyDto,
  ) {
    return this.frailtyService.submitResponse(req.user, formId, body);
  }
}
