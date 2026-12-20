import { fireEvent, render, screen } from '@testing-library/react-native';
import { ExportThoughts } from '../../src/features/export-thoughts';

const saved = {
  id: 'private-id',
  text: 'Synthetic 🪷\n"line"',
  nextStep: 'Synthetic step',
  status: 'handled' as const,
  origin: 'boat' as const,
  createdAt: '2026-09-01T12:00:00.000Z',
  updatedAt: '2026-09-01T12:00:00.000Z',
  handledAt: '2026-09-01T12:00:00.000Z',
  revisitAt: null,
  drawing: '[[[0,1],[1000,999]]]',
  rating: 7,
};
const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));
function setup() {
  const repository = {
    savedThoughts: jest.fn().mockResolvedValue([saved]),
    getThought: jest.fn().mockResolvedValue(saved),
  };
  const saveFile = jest.fn().mockResolvedValue(true);
  return { repository, saveFile };
}
test('only confirmed saved data reaches Files, with structured strokes and no extra fields', async () => {
  const props = setup();
  await render(<ExportThoughts {...props} />);
  await press('Export all thoughts');
  await press('Cancel export');
  expect(props.repository.savedThoughts).not.toHaveBeenCalled();
  expect(props.saveFile).not.toHaveBeenCalled();
  await press('Export all thoughts');
  await press('Choose folder');
  const { id: _id, rating: _rating, ...fields } = saved;
  expect(JSON.parse(props.saveFile.mock.calls[0][0])).toEqual({
    version: 1,
    thoughts: [
      {
        ...fields,
        drawing: [
          [
            [0, 1],
            [1000, 999],
          ],
        ],
      },
    ],
  });
  expect(screen.getByText('Copy saved.')).toBeVisible();
});
test('single export rereads only the saved record and handles cancellation and failure privately', async () => {
  const props = setup();
  props.saveFile.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('sensitive detail'));
  await render(<ExportThoughts {...props} id={saved.id} />);
  for (let i = 0; i < 2; i++) {
    await press('Export this thought');
    await press('Choose folder');
    expect(screen.queryByText('Copy saved.')).toBeNull();
  }
  expect(props.repository.getThought).toHaveBeenCalledWith(saved.id);
  expect(props.repository.savedThoughts).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.queryByText(/sensitive detail/)).toBeNull();
});

test('an empty Waiting Room never opens Files', async () => {
  const props = setup();
  props.repository.savedThoughts.mockResolvedValue([]);
  await render(<ExportThoughts {...props} />);
  await press('Export all thoughts');
  await press('Choose folder');
  expect(props.saveFile).not.toHaveBeenCalled();
  expect(screen.getByText('There are no saved thoughts to export.')).toBeVisible();
});

test('a deleted item or invalid drawing never produces a partial copy', async () => {
  const props = setup();
  props.repository.getThought
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ ...saved, drawing: 'invalid' });
  await render(<ExportThoughts {...props} id={saved.id} />);
  for (let n = 0; n < 2; n++) {
    await press('Export this thought');
    await press('Choose folder');
    expect(screen.getByRole('alert')).toBeVisible();
  }
  expect(props.saveFile).not.toHaveBeenCalled();
});
